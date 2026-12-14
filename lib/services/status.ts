import { many, one, query, withTransaction } from '@/lib/db'
import { forbidden, notFound } from '@/lib/api/errors'

export type StatusItem = {
  id: string
  userId: string
  userName: string
  avatarUrl: string | null
  type: 'text' | 'image' | 'video'
  content: string | null
  background: string | null
  caption: string | null
  mediaUrl: string | null
  createdAt: string
  expiresAt: string
  viewers: number
  viewedByMe: boolean
  isMine: boolean
}

/** Contacts the user follows (one-way contact rows both ways simplify audience checks). */
async function contactIds(userId: string) {
  const rows = await many<{ id: string }>(
    `select contact_user_id as id from contacts where owner_id = $1`,
    [userId],
  )
  return rows.map((r) => r.id)
}

export async function createStatus(
  userId: string,
  input: {
    type: 'text' | 'image' | 'video'
    content?: string
    caption?: string
    background?: string
    mediaId?: string
    privacy: 'contacts' | 'contacts_except' | 'selected' | 'everyone'
    audience?: string[]
  },
) {
  const row = await one<{ id: string; expires_at: Date }>(
    `insert into statuses (user_id, type, content, background, caption, media_id, privacy, audience)
     values ($1,$2,$3,$4,$5,$6,$7,$8) returning id, expires_at`,
    [
      userId,
      input.type,
      input.content ?? null,
      input.background ?? '#0E7A5F',
      input.caption ?? null,
      input.mediaId ?? null,
      input.privacy,
      JSON.stringify(input.audience ?? []),
    ],
  )
  return { id: row!.id, expiresAt: row!.expires_at.toISOString() }
}

/**
 * Status feed. Visibility is computed per status on the server: the author sees everything,
 * everyone else must pass the audience rule. Expired items are excluded.
 */
export async function listStatusFeed(userId: string, scope: 'recent' | 'viewed' | 'mine' | 'archive') {
  const contacts = await contactIds(userId)
  const params: unknown[] = scope === 'mine' ? [userId] : [userId, contacts]
  const clauses = [
    scope === 'mine' ? 'st.user_id = $1' : '(st.user_id = $1 or st.user_id = any($2::uuid[]))',
    scope === 'archive' ? 'st.deleted_at is not null' : 'st.deleted_at is null and st.expires_at > now()',
  ]
  const rows = await many<{
    id: string
    user_id: string
    user_name: string
    avatar_key: string | null
    type: 'text' | 'image' | 'video'
    content: string | null
    background: string | null
    caption: string | null
    media_key: string | null
    created_at: Date
    expires_at: Date
    privacy: string
    audience: string[]
    viewer_count: string
    viewed_by_me: boolean
  }>(
    `select st.id, st.user_id, u.name as user_name, mf.storage_key as avatar_key, st.type, st.content,
            st.background, st.caption, mf2.storage_key as media_key, st.created_at, st.expires_at,
            st.privacy, st.audience,
            (select count(*) from status_viewers sv where sv.status_id = st.id) as viewer_count,
            exists(select 1 from status_viewers sv where sv.status_id = st.id and sv.viewer_id = $1) as viewed_by_me
     from statuses st
     join users u on u.id = st.user_id
     left join media_files mf on mf.id = u.avatar_media_id
     left join media_files mf2 on mf2.id = st.media_id
     where ${clauses.join(' and ')}
     order by st.created_at desc limit 100`,
    params,
  )

  const visible = rows.filter((row) => {
    if (row.user_id === userId) return true
    switch (row.privacy) {
      case 'everyone':
        return true
      case 'contacts':
        return contacts.includes(row.user_id)
      case 'contacts_except':
        return contacts.includes(row.user_id) && !row.audience.includes(userId)
      case 'selected':
        return row.audience.includes(userId)
      default:
        return false
    }
  })

  const mapped = visible.map<StatusItem>((row) => ({
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    avatarUrl: row.avatar_key ? `/api/media/by-key/${row.avatar_key}` : null,
    type: row.type,
    content: row.content,
    background: row.background,
    caption: row.caption,
    mediaUrl: row.media_key ? `/api/media/by-key/${row.media_key}` : null,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    viewers: Number(row.viewer_count),
    viewedByMe: row.viewed_by_me,
    isMine: row.user_id === userId,
  }))

  if (scope === 'viewed') return mapped.filter((s) => s.viewedByMe && !s.isMine)
  if (scope === 'recent') return mapped.filter((s) => !s.viewedByMe || s.isMine)
  return mapped
}

export async function getStatus(statusId: string, viewerId: string) {
  const row = await one<{
    id: string
    user_id: string
    type: 'text' | 'image' | 'video'
    content: string | null
    background: string | null
    caption: string | null
    media_key: string | null
    created_at: Date
    expires_at: Date
    deleted_at: Date | null
    privacy: string
    audience: string[]
  }>(
    `select st.*, mf.storage_key as media_key from statuses st
     left join media_files mf on mf.id = st.media_id where st.id = $1`,
    [statusId],
  )
  if (!row || row.deleted_at) throw notFound('Status not found')
  const isOwner = row.user_id === viewerId
  if (!isOwner) {
    const row2 = await one<{ exists: boolean }>(
      `select exists(select 1 from statuses where id = $1 and expires_at > now()) as exists`,
      [statusId],
    )
    if (!row2?.exists) throw notFound('This status has expired')
    const allowed = await one<{ ok: boolean }>(
      `select (
         ($2 = 'everyone') or
         ($2 = 'contacts' and exists(select 1 from contacts where owner_id = $3 and contact_user_id = $1)) or
         ($2 = 'contacts_except' and exists(select 1 from contacts where owner_id = $3 and contact_user_id = $1) and not ($4::jsonb ? $3)) or
         ($2 = 'selected' and ($4::jsonb ? $3))
       ) as ok`,
      [row.user_id, row.privacy, viewerId, JSON.stringify(row.audience ?? [])],
    )
    if (!allowed?.ok) throw forbidden('You are not in this status audience')
    await query(
      `insert into status_viewers (status_id, viewer_id) values ($1,$2) on conflict (status_id, viewer_id) do nothing`,
      [statusId, viewerId],
    )
    const { emitToUsers } = await import('@/lib/realtime/server')
    await emitToUsers([row.user_id], 'status:viewed', { statusId, viewerId })
  }
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    content: row.content,
    background: row.background,
    caption: row.caption,
    mediaUrl: row.media_key ? `/api/media/by-key/${row.media_key}` : null,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    isMine: isOwner,
  }
}

export async function listViewers(statusId: string, ownerId: string) {
  const row = await one<{ user_id: string }>(`select user_id from statuses where id = $1`, [statusId])
  if (!row) throw notFound('Status not found')
  if (row.user_id !== ownerId) throw forbidden('Only the author can see viewers')
  const rows = await many<{ viewer_id: string; name: string; viewed_at: Date; avatar_key: string | null }>(
    `select sv.viewer_id, u.name, sv.viewed_at, mf.storage_key as avatar_key
     from status_viewers sv join users u on u.id = sv.viewer_id
     left join media_files mf on mf.id = u.avatar_media_id
     where sv.status_id = $1 order by sv.viewed_at desc`,
    [statusId],
  )
  return rows.map((r) => ({
    id: r.viewer_id,
    name: r.name,
    viewedAt: r.viewed_at.toISOString(),
    avatarUrl: r.avatar_key ? `/api/media/by-key/${r.avatar_key}` : null,
  }))
}

export async function reactToStatus(statusId: string, userId: string, emoji: string) {
  const status = await one<{ user_id: string }>(`select user_id from statuses where id = $1 and deleted_at is null`, [
    statusId,
  ])
  if (!status) throw notFound('Status not found')
  await query(
    `insert into status_reactions (status_id, user_id, emoji) values ($1,$2,$3)
     on conflict (status_id, user_id) do update set emoji = excluded.emoji`,
    [statusId, userId, emoji],
  )
  const { createNotification } = await import('./settings')
  if (status.user_id !== userId) {
    await createNotification({
      userId: status.user_id,
      type: 'status_reaction',
      title: 'New reaction on your status',
      body: emoji,
      data: { statusId },
    })
  }
  return { reacted: true }
}

export async function listStatusReplies(statusId: string, ownerId: string) {
  const status = await one<{ user_id: string }>(`select user_id from statuses where id = $1`, [statusId])
  if (!status) throw notFound('Status not found')
  if (status.user_id !== ownerId) throw forbidden('Only the author can see replies')
  const rows = await many<{ id: string; user_id: string; emoji: string; name: string; created_at: Date }>(
    `select sr.id, sr.user_id, sr.emoji, u.name, sr.created_at
     from status_reactions sr join users u on u.id = sr.user_id
     where sr.status_id = $1 order by sr.created_at desc`,
    [statusId],
  )
  return rows.map((r) => ({ id: r.id, userId: r.user_id, emoji: r.emoji, name: r.name, createdAt: r.created_at.toISOString() }))
}

export async function deleteStatus(statusId: string, userId: string) {
  const row = await one<{ user_id: string }>(`select user_id from statuses where id = $1`, [statusId])
  if (!row) throw notFound('Status not found')
  if (row.user_id !== userId) throw forbidden('You can only delete your own status')
  await query(`update statuses set deleted_at = now() where id = $1`, [statusId])
  return { deleted: true }
}

export async function purgeExpiredStatuses() {
  const res = await query(`update statuses set deleted_at = now() where expires_at < now() and deleted_at is null`)
  return res.rowCount ?? 0
}

void withTransaction
