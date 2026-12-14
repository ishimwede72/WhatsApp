import { cookies, headers } from 'next/headers'
import { one, query } from '@/lib/db'
import { opaqueToken } from '@/lib/utils/ids'
import { sha256 } from './tokens'
import { fromNow, DAY } from '@/lib/utils/time'
import { env, isProd } from '@/lib/env'
import type { AuthContext } from './types'

export const SESSION_COOKIE = 'ws_session'
export const SESSION_TTL_MS = 30 * DAY
export const REMEMBER_TTL_MS = 90 * DAY

export type SessionUser = {
  id: string
  name: string
  email: string | null
  phone: string | null
  about: string | null
  status: string
  onboarded_at: string | null
  email_verified: boolean
  phone_verified: boolean
  avatar_url: string | null
}

type SessionRow = {
  session_id: string
  device_id: string | null
  expires_at: Date
  last_used_at: Date
  user_id: string
  name: string
  email: string | null
  phone: string | null
  about: string | null
  status: string
  onboarded_at: Date | null
  avatar_url: string | null
  verified_email: boolean
  verified_phone: boolean
  revoked_at: Date | null
}

const USER_SELECT = `
  select s.id as session_id, s.device_id, s.expires_at, s.last_used_at, s.revoked_at,
         u.id as user_id, u.name, u.email, u.phone, u.about, u.status, u.onboarded_at,
         (select mf.storage_key from media_files mf where mf.id = u.avatar_media_id) as avatar_url,
         exists(select 1 from verification_tokens v where v.user_id = u.id and v.purpose = 'verify_email' and v.consumed_at is not null) as verified_email,
         exists(select 1 from verification_tokens v where v.user_id = u.id and v.purpose = 'verify_phone' and v.consumed_at is not null) as verified_phone
  from sessions s join users u on u.id = s.user_id
`

const SAFE_SELECT = USER_SELECT

export async function createSession(opts: {
  userId: string
  deviceId?: string | null
  userAgent?: string | null
  ip?: string | null
  remember?: boolean
}) {
  const token = opaqueToken(32)
  const ttl = opts.remember ? REMEMBER_TTL_MS : SESSION_TTL_MS
  const row = await one<{ id: string; expires_at: Date }>(
    `insert into sessions (user_id, device_id, token_hash, user_agent, ip, expires_at)
     values ($1,$2,$3,$4,$5,$6) returning id, expires_at`,
    [opts.userId, opts.deviceId ?? null, sha256(token), opts.userAgent ?? null, opts.ip ?? null, fromNow(ttl)],
  )
  return { token, sessionId: row!.id, expiresAt: row!.expires_at }
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd || env.APP_URL.startsWith('https'),
    path: '/',
    expires: expiresAt,
  })
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
}

function mapRow(row: SessionRow): AuthContext {
  return {
    userId: row.user_id,
    sessionId: row.session_id,
    deviceId: row.device_id,
    user: {
      id: row.user_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      about: row.about,
      status: row.status,
      onboardedAt: row.onboarded_at ? row.onboarded_at.toISOString() : null,
      avatarUrl: row.avatar_url,
      emailVerified: Boolean(row.verified_email),
      phoneVerified: Boolean(row.verified_phone),
    },
  }
}

export async function getAuthContextFromToken(token: string | undefined | null): Promise<AuthContext | null> {
  if (!token) return null
  const row = await one<SessionRow>(`${SAFE_SELECT} where s.token_hash = $1 limit 1`, [sha256(token)])
  if (!row) return null
  if (row.revoked_at) return null
  if (row.expires_at.getTime() < Date.now()) return null
  if (row.status !== 'active') return null
  // Sliding expiry: refresh usage at most once a minute to avoid write amplification.
  if (Date.now() - row.last_used_at.getTime() > 60_000) {
    await query('update sessions set last_used_at = now() where id = $1', [row.session_id])
    await query('update devices set last_active_at = now() where id = $1', [row.device_id])
    await query('update users set last_seen_at = now() where id = $1', [row.user_id])
  }
  return mapRow(row)
}

export async function getSession(): Promise<AuthContext | null> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  return getAuthContextFromToken(token)
}

/** Server components: redirect to /auth/login preserving the requested path. */
export async function requireUser(nextPath?: string): Promise<AuthContext> {
  const ctx = await getSession()
  if (!ctx) {
    const { redirect } = await import('next/navigation')
    const target = nextPath ? `/auth/login?next=${encodeURIComponent(nextPath)}` : '/auth/login'
    redirect(target)
  }
  return ctx as AuthContext
}

export async function revokeSession(sessionId: string) {
  await query('update sessions set revoked_at = now() where id = $1 and revoked_at is null', [sessionId])
}

export async function revokeAllSessions(userId: string, exceptSessionId?: string) {
  await query(
    `update sessions set revoked_at = now()
     where user_id = $1 and revoked_at is null and ($2::uuid is null or id <> $2)`,
    [userId, exceptSessionId ?? null],
  )
}

export async function requestMeta() {
  const h = await headers()
  const forwarded = h.get('x-forwarded-for')
  return {
    ip: forwarded ? forwarded.split(',')[0]!.trim() : h.get('x-real-ip'),
    userAgent: h.get('user-agent'),
  }
}

export async function bindDevice(opts: {
  userId: string
  name: string
  platform?: string
  os?: string | null
  browser?: string | null
  ip?: string | null
}) {
  const row = await one<{ id: string }>(
    `insert into devices (user_id, name, platform, os, browser, ip, trusted)
     values ($1,$2,$3,$4,$5,$6,true) returning id`,
    [opts.userId, opts.name, opts.platform ?? 'web', opts.os ?? null, opts.browser ?? null, opts.ip ?? null],
  )
  return row!.id
}

export function describeUserAgent(ua: string | null | undefined) {
  if (!ua) return { name: 'Unknown device', os: null as string | null, browser: null as string | null }
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS X|Macintosh/i.test(ua)
      ? 'macOS'
      : /Android/i.test(ua)
        ? 'Android'
        : /iPhone|iPad|iOS/i.test(ua)
          ? 'iOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : null
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /OPR\//i.test(ua)
      ? 'Opera'
      : /Chrome\//i.test(ua)
        ? 'Chrome'
        : /Safari\//i.test(ua)
          ? 'Safari'
          : /Firefox\//i.test(ua)
            ? 'Firefox'
            : null
  const name = [browser, os].filter(Boolean).join(' on ') || 'Browser'
  return { name, os, browser }
}
