import { many, one, query, withTransaction } from '@/lib/db'
import { ApiError, badRequest, conflict, forbidden, notFound, unauthenticated } from '@/lib/api/errors'
import { hashPassword, validatePasswordStrength, verifyPassword } from '@/lib/auth/password'
import { sha256 } from '@/lib/auth/tokens'
import { bindDevice, createSession, describeUserAgent, revokeAllSessions } from '@/lib/auth/session'
import { numericCode, opaqueToken, safeEqual } from '@/lib/utils/ids'
import { fromNow, MINUTE } from '@/lib/utils/time'
import { env, isDev } from '@/lib/env'
import { sendVerificationCode } from '@/lib/services/notify'

const MAX_ATTEMPTS = 5
const CODE_TTL = 10 * MINUTE

export type SignUpInput = {
  name: string
  email?: string | null
  phone?: string | null
  password: string
  acceptTerms: boolean
}

export async function signUp(input: SignUpInput, meta: { ip: string | null; userAgent: string | null }) {
  if (!input.acceptTerms) throw badRequest('You must accept the terms to continue', { acceptTerms: 'Required' })
  const email = input.email?.trim().toLowerCase() || null
  const phone = input.phone?.trim() || null
  if (!email && !phone) {
    throw badRequest('Add an email address or a phone number', { email: 'Email or phone is required' })
  }
  validatePasswordStrength(input.password, [input.name, email ?? '', phone ?? ''])

  const existing = await one<{ email: string | null; phone: string | null }>(
    `select email, phone from users where (email is not null and lower(email) = lower($1)) or (phone is not null and phone = $2) limit 1`,
    [email, phone],
  )
  if (existing) throw conflict('An account with those details already exists')

  const passwordHash = await hashPassword(input.password)
  const user = await withTransaction(async (client) => {
    const inserted = await client.query<{ id: string }>(
      `insert into users (name, email, phone, password_hash) values ($1,$2,$3,$4) returning id`,
      [input.name.trim(), email, phone, passwordHash],
    )
    const userId = inserted.rows[0]!.id
    await client.query(`insert into user_profiles (user_id) values ($1)`, [userId])
    await client.query(`insert into privacy_settings (user_id) values ($1)`, [userId])
    await client.query(`insert into security_settings (user_id) values ($1)`, [userId])
    await client.query(`insert into user_preferences (user_id) values ($1)`, [userId])
    return { id: userId }
  })

  const device = describeUserAgent(meta.userAgent)
  const deviceId = await bindDevice({ userId: user.id, name: device.name, os: device.os, browser: device.browser, ip: meta.ip })
  const session = await createSession({ userId: user.id, deviceId, userAgent: meta.userAgent, ip: meta.ip })
  await query(`insert into audit_logs (user_id, action, ip, user_agent) values ($1,'account.created',$2,$3)`, [
    user.id,
    meta.ip,
    meta.userAgent,
  ])

  // Fire verification tokens for every channel the user provided (errors must not break signup).
  const devCodes: Record<string, string> = {}
  if (email) {
    const code = await issueVerificationCode(user.id, 'verify_email', 'email', email)
    if (code) devCodes.email = code
  }
  if (phone) {
    const code = await issueVerificationCode(user.id, 'verify_phone', 'phone', phone)
    if (code) devCodes.phone = code
  }

  return { userId: user.id, session, deviceId, needsVerification: { email: Boolean(email), phone: Boolean(phone) }, devCodes }
}

export async function issueVerificationCode(
  userId: string,
  purpose: 'verify_email' | 'verify_phone' | 'reset_password' | 'change_contact' | 'two_step',
  channel: 'email' | 'phone',
  target: string | null,
) {
  const code = numericCode(6)
  await query(
    `update verification_tokens set consumed_at = now() where user_id = $1 and purpose = $2 and consumed_at is null`,
    [userId, purpose],
  )
  await query(
    `insert into verification_tokens (user_id, purpose, channel, target, code_hash, expires_at)
     values ($1,$2,$3,$4,$5,$6)`,
    [userId, purpose, channel, target, sha256(code), fromNow(CODE_TTL)],
  )
  try {
    await sendVerificationCode({ channel, target, code, purpose })
  } catch {
    /* delivery failures must not break the request; the outbox keeps the record */
  }
  // Dev/test only: surface the code so the flow is usable without an email provider.
  return isDev || env.NODE_ENV === 'test' ? code : undefined
}

export async function signIn(
  input: { identifier: string; password: string; remember?: boolean },
  meta: { ip: string | null; userAgent: string | null },
) {
  const identifier = input.identifier.trim()
  const row = await one<{
    id: string
    password_hash: string
    status: string
    two_step_enabled: boolean | null
    name: string
    email: string | null
    phone: string | null
  }>(
    `select u.id, u.password_hash, u.status, ss.two_step_enabled, u.name, u.email, u.phone
     from users u left join security_settings ss on ss.user_id = u.id
     where u.deleted_at is null and (lower(u.email) = lower($1) or u.phone = $1) limit 1`,
    [identifier],
  )
  const valid = row ? await verifyPassword(row.password_hash, input.password) : false
  if (!row || !valid) {
    await query(`insert into audit_logs (user_id, action, metadata) values ($1,'auth.login_failed',$2)`, [
      row?.id ?? null,
      JSON.stringify({ identifier: identifier.slice(0, 3) + '***' }),
    ])
    throw unauthenticated('Incorrect email/phone or password')
  }
  if (row.status !== 'active') throw forbidden('This account is disabled. Contact support.')

  if (row.two_step_enabled) {
    const challengeId = opaqueToken(18)
    await query(
      `insert into verification_tokens (user_id, purpose, channel, target, code_hash, expires_at, payload)
       values ($1,'two_step','email',$2,$3,$4,$5)`,
      [row.id, row.email, sha256(challengeId), fromNow(10 * MINUTE), JSON.stringify({ remember: Boolean(input.remember) })],
    )
    return { twoStep: true as const, challengeId, hasRecoveryEmail: Boolean(row.email) }
  }

  const device = describeUserAgent(meta.userAgent)
  const deviceId = await bindDevice({ userId: row.id, name: device.name, os: device.os, browser: device.browser, ip: meta.ip })
  const session = await createSession({
    userId: row.id,
    deviceId,
    userAgent: meta.userAgent,
    ip: meta.ip,
    remember: input.remember,
  })
  await query(`update users set last_seen_at = now() where id = $1`, [row.id])
  await query(`insert into audit_logs (user_id, action, ip, user_agent) values ($1,'auth.login',$2,$3)`, [
    row.id,
    meta.ip,
    meta.userAgent,
  ])
  return { twoStep: false as const, userId: row.id, session, deviceId }
}

export async function completeTwoStep(challengeId: string, code: string, meta: { ip: string | null; userAgent: string | null }) {
  const row = await one<{ id: string; user_id: string; code_hash: string; attempts: number; expires_at: Date; payload: { remember?: boolean } }>(
    `select id, user_id, code_hash, attempts, expires_at, payload from verification_tokens
     where purpose = 'two_step' and code_hash = $1 and consumed_at is null limit 1`,
    [sha256(challengeId)],
  )
  if (!row) throw unauthenticated('This verification session is no longer valid')
  if (row.expires_at.getTime() < Date.now()) throw unauthenticated('Verification expired, sign in again')
  if (row.attempts >= MAX_ATTEMPTS) throw new ApiError('rate_limited', 'Too many attempts. Sign in again.')
  const pin = await one<{ two_step_pin_hash: string | null }>(
    `select two_step_pin_hash from security_settings where user_id = $1`,
    [row.user_id],
  )
  const okPin = await verifyPassword(pin?.two_step_pin_hash, code)
  if (!okPin) {
    await query(`update verification_tokens set attempts = attempts + 1 where id = $1`, [row.id])
    throw unauthenticated('Incorrect code')
  }
  await query(`update verification_tokens set consumed_at = now() where id = $1`, [row.id])
  const device = describeUserAgent(meta.userAgent)
  const deviceId = await bindDevice({ userId: row.user_id, name: device.name, os: device.os, browser: device.browser, ip: meta.ip })
  const session = await createSession({ userId: row.user_id, deviceId, userAgent: meta.userAgent, ip: meta.ip, remember: row.payload?.remember })
  await query(`insert into audit_logs (user_id, action) values ($1,'auth.two_step')`, [row.user_id])
  return { userId: row.user_id, session, deviceId }
}

export async function verifyCode(input: {
  userId: string
  purpose: 'verify_email' | 'verify_phone' | 'change_contact'
  code: string
}) {
  const row = await one<{ id: string; code_hash: string; attempts: number; expires_at: Date; target: string | null; channel: string }>(
    `select id, code_hash, attempts, expires_at, target, channel from verification_tokens
     where user_id = $1 and purpose = $2 and consumed_at is null order by created_at desc limit 1`,
    [input.userId, input.purpose],
  )
  if (!row) throw notFound('No pending verification. Request a new code.')
  if (row.expires_at.getTime() < Date.now()) throw badRequest('This code has expired', { code: 'Expired' })
  if (row.attempts >= MAX_ATTEMPTS) throw new ApiError('rate_limited', 'Too many attempts. Request a new code.')
  if (!safeEqual(sha256(input.code), row.code_hash)) {
    await query(`update verification_tokens set attempts = attempts + 1 where id = $1`, [row.id])
    throw badRequest('Incorrect code', { code: 'Incorrect code' })
  }
  await query(`update verification_tokens set consumed_at = now() where id = $1`, [row.id])
  await query(`insert into audit_logs (user_id, action, metadata) values ($1,'auth.verified',$2)`, [
    input.userId,
    JSON.stringify({ purpose: input.purpose, channel: row.channel }),
  ])
  return { verified: true, target: row.target }
}

export async function requestPasswordReset(identifier: string) {
  const row = await one<{ id: string; email: string | null; phone: string | null }>(
    `select id, email, phone from users where deleted_at is null and (lower(email) = lower($1) or phone = $1) limit 1`,
    [identifier.trim()],
  )
  let devCode: string | undefined
  if (row) {
    const channel = row.email ? 'email' : 'phone'
    devCode = await issueVerificationCode(row.id, 'reset_password', channel, row.email ?? row.phone)
  }
  // Always the same answer: no account enumeration.
  return { accepted: true as const, devCode }
}

export async function resetPassword(input: { identifier: string; code: string; password: string }) {
  const row = await one<{ id: string }>(
    `select id from users where deleted_at is null and (lower(email) = lower($1) or phone = $1) limit 1`,
    [input.identifier.trim()],
  )
  if (!row) throw badRequest('Invalid or expired recovery code', { code: 'Invalid code' })
  const token = await one<{ id: string; code_hash: string; attempts: number; expires_at: Date }>(
    `select id, code_hash, attempts, expires_at from verification_tokens
     where user_id = $1 and purpose = 'reset_password' and consumed_at is null order by created_at desc limit 1`,
    [row.id],
  )
  if (!token || token.expires_at.getTime() < Date.now()) throw badRequest('Invalid or expired recovery code', { code: 'Expired' })
  if (token.attempts >= MAX_ATTEMPTS) throw new ApiError('rate_limited', 'Too many attempts. Request a new code.')
  if (!safeEqual(sha256(input.code), token.code_hash)) {
    await query(`update verification_tokens set attempts = attempts + 1 where id = $1`, [token.id])
    throw badRequest('Invalid or expired recovery code', { code: 'Incorrect code' })
  }
  validatePasswordStrength(input.password)
  const hash = await hashPassword(input.password)
  await withTransaction(async (client) => {
    await client.query(`update users set password_hash = $1 where id = $2`, [hash, row.id])
    await client.query(`update verification_tokens set consumed_at = now() where id = $1`, [token.id])
    await client.query(`update sessions set revoked_at = now() where user_id = $1 and revoked_at is null`, [row.id])
    await client.query(`insert into audit_logs (user_id, action) values ($1,'auth.password_reset')`, [row.id])
  })
  return { ok: true as const }
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string, sessionId: string) {
  const row = await one<{ password_hash: string }>(`select password_hash from users where id = $1`, [userId])
  if (!row) throw notFound('User not found')
  if (!(await verifyPassword(row.password_hash, currentPassword))) {
    throw badRequest('Current password is incorrect', { currentPassword: 'Incorrect password' })
  }
  validatePasswordStrength(newPassword)
  const hash = await hashPassword(newPassword)
  await query(`update users set password_hash = $1 where id = $2`, [hash, userId])
  await revokeAllSessions(userId, sessionId)
  await query(`insert into audit_logs (user_id, action) values ($1,'auth.password_changed')`, [userId])
  return { ok: true as const }
}

export async function enableTwoStep(userId: string, pin: string, recoveryEmail?: string | null) {
  if (!/^\d{6}$/.test(pin)) throw badRequest('Use a 6-digit PIN', { pin: 'Must be 6 digits' })
  const hash = await hashPassword(pin)
  await query(
    `update security_settings set two_step_enabled = true, two_step_pin_hash = $1, recovery_email = $2, updated_at = now() where user_id = $3`,
    [hash, recoveryEmail ?? null, userId],
  )
  await query(`insert into audit_logs (user_id, action) values ($1,'security.two_step_enabled')`, [userId])
}

export async function disableTwoStep(userId: string, pin: string) {
  const row = await one<{ two_step_pin_hash: string | null }>(
    `select two_step_pin_hash from security_settings where user_id = $1`,
    [userId],
  )
  if (!(await verifyPassword(row?.two_step_pin_hash, pin))) {
    throw badRequest('Incorrect PIN', { pin: 'Incorrect PIN' })
  }
  await query(
    `update security_settings set two_step_enabled = false, two_step_pin_hash = null, updated_at = now() where user_id = $1`,
    [userId],
  )
  await query(`insert into audit_logs (user_id, action) values ($1,'security.two_step_disabled')`, [userId])
}

export async function listOwnSessions(userId: string, currentSessionId: string) {
  const rows = await many<{
    id: string
    device_id: string | null
    device_name: string | null
    ip: string | null
    user_agent: string | null
    created_at: Date
    last_used_at: Date
  }>(
    `select s.id, s.device_id, d.name as device_name, s.ip, s.user_agent, s.created_at, s.last_used_at
     from sessions s left join devices d on d.id = s.device_id
     where s.user_id = $1 and s.revoked_at is null and s.expires_at > now()
     order by s.last_used_at desc`,
    [userId],
  )
  return rows.map((r) => ({ ...r, current: r.id === currentSessionId }))
}

export async function listDevices(userId: string) {
  const rows = await many<{
    id: string
    name: string
    platform: string
    os: string | null
    browser: string | null
    ip: string | null
    trusted: boolean
    first_seen_at: Date
    last_active_at: Date
  }>(
    `select id, name, platform, os, browser, ip, trusted, first_seen_at, last_active_at
     from devices where user_id = $1 and revoked_at is null order by last_active_at desc`,
    [userId],
  )
  return rows.map((r) => ({ ...r, lastSeenAt: r.last_active_at.toISOString(), firstSeenAt: r.first_seen_at.toISOString() }))
}

export async function revokeDevice(userId: string, deviceId: string) {
  const device = await one<{ id: string }>(`select id from devices where id = $1 and user_id = $2 and revoked_at is null`, [
    deviceId,
    userId,
  ])
  if (!device) throw notFound('Device not found')
  await withTransaction(async (client) => {
    await client.query(`update devices set revoked_at = now() where id = $1`, [deviceId])
    await client.query(`update sessions set revoked_at = now() where device_id = $1 and revoked_at is null`, [deviceId])
    await client.query(`insert into audit_logs (user_id, action, target_type, target_id) values ($1,'device.revoked','device',$2)`, [
      userId,
      deviceId,
    ])
  })
}

/** Revokes every session except the one making the request. */
export async function revokeOtherSessions(userId: string, currentSessionId: string) {
  const res = await query(
    `update sessions set revoked_at = now() where user_id = $1 and id <> $2 and revoked_at is null`,
    [userId, currentSessionId],
  )
  await query(`insert into audit_logs (user_id, action) values ($1,'sessions.revoked_others')`, [userId])
  return res.rowCount ?? 0
}
