import { many, one, withTransaction } from '@/lib/db'
import { notFound, unauthenticated } from '@/lib/api/errors'

export type PublicUser = {
  id: string
  name: string
  about: string | null
  avatarUrl: string | null
  presence: 'online' | 'away' | 'offline'
  lastSeenAt: string | null
  isContact: boolean
  isBlocked: boolean
}

const USER_COLUMNS = `
  u.id, u.name, u.about, u.presence, u.last_seen_at,
  (select mf.storage_key from media_files mf where mf.id = u.avatar_media_id) as avatar_media_key
`

export async function findUserByEmailOrPhone(identifier: string) {
  const value = identifier.trim()
  const isEmail = value.includes('@')
  return one<{
    id: string
    name: string
    email: string | null
    phone: string | null
    password_hash: string
    status: string
    onboarded_at: Date | null
  }>(
    `select id, name, email, phone, password_hash, status, onboarded_at from users
     where deleted_at is null and ${isEmail ? 'lower(email) = lower($1)' : 'phone = $1'} limit 1`,
    [value],
  )
}

export async function findUserById(id: string) {
  return one<{ id: string; name: string; email: string | null; phone: string | null; status: string; about: string | null; onboarded_at: Date | null; avatar_media_id: string | null }>(
    `select id, name, email, phone, status, about, onboarded_at, avatar_media_id from users where id = $1 and deleted_at is null`,
    [id],
  )
}

/**
 * Public profile projection. Privacy is applied here (server side) so a hidden field never
 * reaches the client payload at all.
 */
export async function getPublicProfile(viewerId: string, targetId: string): Promise<PublicUser | null> {
  const row = await one<{
    id: string
    name: string
    about: string | null
    presence: 'online' | 'away' | 'offline'
    last_seen_at: Date | null
    last_seen: string
    online: string
    is_contact: boolean
    is_blocked: boolean
    avatar_media_key: string | null
  }>(
    `select ${USER_COLUMNS},
            coalesce(ps.last_seen, 'everyone') as last_seen,
            coalesce(ps.online, 'everyone') as online,
            exists(select 1 from contacts c where c.owner_id = $1 and c.contact_user_id = u.id) as is_contact,
            exists(select 1 from blocked_users b where b.user_id = $1 and b.blocked_user_id = u.id) as is_blocked
     from users u left join privacy_settings ps on ps.user_id = u.id
     where u.id = $2 and u.deleted_at is null`,
    [viewerId, targetId],
  )
  if (!row) return null
  const audienceAllows = (setting: string) =>
    setting === 'everyone' || (setting === 'contacts' && row.is_contact)
  const showLastSeen = audienceAllows(row.last_seen)
  const showOnline = audienceAllows(row.online)
  const self = viewerId === targetId
  return {
    id: row.id,
    name: row.name,
    about: row.about,
    avatarUrl: row.avatar_media_key ? `/api/media/by-key/${row.avatar_media_key}` : null,
    presence: showOnline ? row.presence : 'offline',
    lastSeenAt: showLastSeen || self ? row.last_seen_at?.toISOString() ?? null : null,
    isContact: row.is_contact,
    isBlocked: row.is_blocked,
  }
}

export async function searchUsers(viewerId: string, q: string, limit = 20) {
  const term = `%${q.replace(/[%_]/g, '')}%`
  return many<PublicUser>(
    `select ${USER_COLUMNS}, false as is_blocked, exists(select 1 from contacts c where c.owner_id = $1 and c.contact_user_id = u.id) as is_contact
     from users u
     where u.deleted_at is null and u.id <> $1 and u.status = 'active'
       and (u.name ilike $2 or u.email ilike $2 or u.phone like $3)
       and not exists (select 1 from blocked_users b where b.user_id = $1 and b.blocked_user_id = u.id)
     order by u.name limit $4`,
    [viewerId, term, term, limit],
  ).then((rows) =>
    rows.map((r) => ({
      ...r,
      avatarUrl: (r as unknown as { avatar_media_key: string | null }).avatar_media_key
        ? `/api/media/by-key/${(r as unknown as { avatar_media_key: string }).avatar_media_key}`
        : null,
    })),
  )
}

export async function isBlockedEitherWay(a: string, b: string) {
  const row = await one(
    `select 1 from blocked_users where (user_id = $1 and blocked_user_id = $2) or (user_id = $2 and blocked_user_id = $1) limit 1`,
    [a, b],
  )
  return Boolean(row)
}

export async function blockUser(userId: string, targetId: string, reason?: string | null) {
  await one(
    `insert into blocked_users (user_id, blocked_user_id, reason) values ($1,$2,$3)
     on conflict (user_id, blocked_user_id) do update set reason = excluded.reason returning id`,
    [userId, targetId, reason ?? null],
  )
}

export async function unblockUser(userId: string, targetId: string) {
  await one(`delete from blocked_users where user_id = $1 and blocked_user_id = $2 returning id`, [userId, targetId])
}

export async function updateOwnProfile(
  userId: string,
  patch: { name?: string; about?: string; avatarMediaId?: string | null },
) {
  const sets: string[] = []
  const values: unknown[] = []
  let i = 1
  if (patch.name !== undefined) {
    sets.push(`name = $${i++}`)
    values.push(patch.name)
  }
  if (patch.about !== undefined) {
    sets.push(`about = $${i++}`)
    values.push(patch.about)
  }
  if (patch.avatarMediaId !== undefined) {
    sets.push(`avatar_media_id = $${i++}`)
    values.push(patch.avatarMediaId)
  }
  if (!sets.length) return findUserById(userId)
  values.push(userId)
  return one(`update users set ${sets.join(', ')} where id = $${i} returning id`, values)
}

/** Permanently removes an account after re-checking the password. */
export async function deleteAccount(userId: string, password: string) {
  const row = await one<{ password_hash: string }>(`select password_hash from users where id = $1`, [userId])
  if (!row) throw notFound('Account not found')
  const { verifyPassword } = await import('@/lib/auth/password')
  const valid = await verifyPassword(row.password_hash, password)
  if (!valid) throw unauthenticated('That password is not correct')
  await withTransaction(async (client) => {
    await client.query(`update sessions set revoked_at = now() where user_id = $1 and revoked_at is null`, [userId])
    await client.query(
      `update users set deleted_at = now(), status = 'deleted', email = null, phone = null,
              name = 'Deleted account', about = null where id = $1`,
      [userId],
    )
    await client.query(`insert into audit_logs (user_id, action) values ($1,'account.deleted')`, [userId])
  })
  return { deleted: true }
}

export async function exportAccountSummary(userId: string) {
  const counts = await one<{ conversations: string; messages: string; contacts: string; media: string }>(
    `select
       (select count(*) from conversation_participants where user_id = $1) as conversations,
       (select count(*) from messages where sender_id = $1 and deleted_at is null) as messages,
       (select count(*) from contacts where owner_id = $1) as contacts,
       (select count(*) from media_files where owner_id = $1 and deleted_at is null) as media`,
    [userId],
  )
  return {
    conversations: Number(counts?.conversations ?? 0),
    messages: Number(counts?.messages ?? 0),
    contacts: Number(counts?.contacts ?? 0),
    media: Number(counts?.media ?? 0),
    note: 'Full export in JSON is available at GET /api/settings/export.',
  }
}

export async function getProfileCompletion(userId: string) {
  const row = await one<{
    name: string
    about: string | null
    avatar_media_id: string | null
    onboarded_at: Date | null
    contact_count: string
  }>(
    `select u.name, u.about, u.avatar_media_id, u.onboarded_at,
            (select count(*) from contacts c where c.owner_id = u.id) as contact_count
     from users u where u.id = $1`,
    [userId],
  )
  return {
    hasName: Boolean(row?.name && row.name.trim().length > 1),
    hasAvatar: Boolean(row?.avatar_media_id),
    hasAbout: Boolean(row?.about),
    onboarded: Boolean(row?.onboarded_at),
    contactCount: Number(row?.contact_count ?? 0),
  }
}

/** Marks onboarding done. Idempotent: re-running keeps the original timestamp. */
export async function completeOnboarding(userId: string) {
  await one(
    `update users set onboarded_at = coalesce(onboarded_at, now()) where id = $1 returning id`,
    [userId],
  )
  return { onboarded: true }
}
