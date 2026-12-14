import { many, one, withTransaction } from '@/lib/db'
import { conflict, forbidden, notFound } from '@/lib/api/errors'
import { directKey } from '@/lib/utils/ids'
import { truncate } from '@/lib/utils/format'

export type ConversationSummary = {
  id: string
  type: 'direct' | 'group'
  title: string
  avatarUrl: string | null
  lastMessageAt: string | null
  lastMessagePreview: string | null
  unreadCount: number
  isPinned: boolean
  isMuted: boolean
  isArchived: boolean
  isFavorite: boolean
  participantCount: number
  presence?: 'online' | 'away' | 'offline' | null
  otherUserId?: string | null
  memberRole?: string
}

const LIST_SQL = `
  select c.id, c.type, c.title, c.last_message_at, c.last_message_preview,
         (select mf.storage_key from media_files mf where mf.id = c.avatar_media_id) as avatar_key,
         coalesce(cp.is_pinned, false) as is_pinned,
         (cs.muted_until is not null and cs.muted_until > now()) as is_muted,
         exists(select 1 from conversation_archives ca where ca.conversation_id = c.id and ca.user_id = $1) as is_archived,
         exists(select 1 from conversation_favorites cf where cf.conversation_id = c.id and cf.user_id = $1) as is_favorite,
         cp.role as member_role,
         (select count(*) from conversation_participants p2 where p2.conversation_id = c.id and p2.left_at is null) as participant_count,
         (select count(*) from messages m
            where m.conversation_id = c.id
              and m.sender_id <> $1
              and m.deleted_at is null
              and m.created_at > coalesce(cp.last_read_at, 'epoch'::timestamptz)) as unread_count,
         (select u2.id from conversation_participants p3 join users u2 on u2.id = p3.user_id
            where p3.conversation_id = c.id and p3.user_id <> $1 and p3.left_at is null limit 1) as other_user_id,
         (select u2.presence from conversation_participants p3 join users u2 on u2.id = p3.user_id
            where p3.conversation_id = c.id and p3.user_id <> $1 and p3.left_at is null limit 1) as other_presence,
         (select u2.name from conversation_participants p3 join users u2 on u2.id = p3.user_id
            where p3.conversation_id = c.id and p3.user_id <> $1 and p3.left_at is null limit 1) as other_name,
         (select mf2.storage_key from conversation_participants p3 join users u2 on u2.id = p3.user_id
            left join media_files mf2 on mf2.id = u2.avatar_media_id
            where p3.conversation_id = c.id and p3.user_id <> $1 and p3.left_at is null limit 1) as other_avatar_key
  from conversations c
  join conversation_participants cp on cp.conversation_id = c.id and cp.user_id = $1
  left join conversation_settings cs on cs.conversation_id = c.id and cs.user_id = $1
  where cp.left_at is null and c.deleted_at is null
`

type Row = {
  id: string
  type: 'direct' | 'group'
  title: string | null
  last_message_at: Date | null
  last_message_preview: string | null
  avatar_key: string | null
  is_pinned: boolean
  is_muted: boolean
  is_archived: boolean
  is_favorite: boolean
  member_role: string
  participant_count: string
  unread_count: string
  other_user_id: string | null
  other_presence: 'online' | 'away' | 'offline' | null
  other_name: string | null
  other_avatar_key: string | null
}

function map(row: Row): ConversationSummary {
  return {
    id: row.id,
    type: row.type,
    title: row.type === 'direct' ? row.other_name ?? 'Unknown' : row.title ?? 'Group',
    avatarUrl: row.type === 'direct'
      ? row.other_avatar_key ? `/api/media/by-key/${row.other_avatar_key}` : null
      : row.avatar_key ? `/api/media/by-key/${row.avatar_key}` : null,
    lastMessageAt: row.last_message_at?.toISOString() ?? null,
    lastMessagePreview: row.last_message_preview,
    unreadCount: Number(row.unread_count),
    isPinned: row.is_pinned,
    isMuted: row.is_muted,
    isArchived: row.is_archived,
    isFavorite: row.is_favorite,
    participantCount: Number(row.participant_count),
    presence: row.other_presence,
    otherUserId: row.other_user_id,
    memberRole: row.member_role,
  }
}

export async function listConversations(
  userId: string,
  filter: 'all' | 'unread' | 'groups' | 'favorites' | 'archived' = 'all',
): Promise<ConversationSummary[]> {
  const conditions: string[] = []
  if (filter === 'archived') conditions.push(`exists(select 1 from conversation_archives ca where ca.conversation_id = c.id and ca.user_id = $1)`)
  else conditions.push(`not exists(select 1 from conversation_archives ca where ca.conversation_id = c.id and ca.user_id = $1)`)
  if (filter === 'groups') conditions.push(`c.type = 'group'`)
  if (filter === 'favorites') conditions.push(`exists(select 1 from conversation_favorites cf where cf.conversation_id = c.id and cf.user_id = $1)`)
  if (filter === 'unread')
    conditions.push(`exists(select 1 from messages m where m.conversation_id = c.id and m.sender_id <> $1 and m.deleted_at is null and m.created_at > coalesce(cp.last_read_at, 'epoch'::timestamptz))`)

  const rows = await many<Row>(
    `${LIST_SQL} and ${conditions.join(' and ')}
     order by coalesce(c.last_message_at, c.created_at) desc limit 200`,
    [userId],
  )
  return rows.map(map)
}

export async function getConversationForUser(conversationId: string, userId: string) {
  const rows = await many<Row>(`${LIST_SQL} and c.id = $2`, [userId, conversationId])
  return rows[0] ? map(rows[0]) : null
}

export async function assertMember(conversationId: string, userId: string) {
  const row = await one<{ role: string }>(
    `select cp.role from conversation_participants cp
     join conversations c on c.id = cp.conversation_id
     where cp.conversation_id = $1 and cp.user_id = $2 and cp.left_at is null and c.deleted_at is null`,
    [conversationId, userId],
  )
  if (!row) throw forbidden('You are not part of this conversation')
  return row
}

export async function getParticipants(conversationId: string) {
  return many<{
    user_id: string
    name: string
    role: string
    presence: string
    last_seen_at: Date | null
    avatar_key: string | null
    about: string | null
  }>(
    `select cp.user_id, u.name, cp.role, u.presence, u.last_seen_at, mf.storage_key as avatar_key, u.about
     from conversation_participants cp
     join users u on u.id = cp.user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where cp.conversation_id = $1 and cp.left_at is null
     order by case cp.role when 'owner' then 0 when 'admin' then 1 else 2 end, u.name`,
    [conversationId],
  )
}

export async function createDirectConversation(userId: string, otherUserId: string) {
  if (userId === otherUserId) throw conflict('You cannot start a chat with yourself')
  const other = await one<{ id: string }>(`select id from users where id = $1 and deleted_at is null`, [otherUserId])
  if (!other) throw notFound('That person could not be found')
  const key = directKey(userId, otherUserId)
  const existing = await one<{ id: string }>(`select id from conversations where direct_key = $1`, [key])
  if (existing) return existing.id
  try {
    return await withTransaction(async (client) => {
      const conv = await client.query<{ id: string }>(
        `insert into conversations (type, direct_key, created_by) values ('direct', $1, $2) returning id`,
        [key, userId],
      )
      const id = conv.rows[0]!.id
      await client.query(
        `insert into conversation_participants (conversation_id, user_id) values ($1,$2), ($1,$3)`,
        [id, userId, otherUserId],
      )
      return id
    })
  } catch (error) {
    // Unique violation: another request created it first.
    const again = await one<{ id: string }>(`select id from conversations where direct_key = $1`, [key])
    if (again) return again.id
    throw error
  }
}

export async function createGroupConversation(
  userId: string,
  input: { title: string; description?: string; participantIds: string[] },
) {
  const unique = [...new Set([userId, ...input.participantIds])]
  if (unique.length < 2) throw conflict('Add at least one other member')
  return withTransaction(async (client) => {
    const conv = await client.query<{ id: string }>(
      `insert into conversations (type, title, description, created_by) values ('group',$1,$2,$3) returning id`,
      [input.title, input.description ?? null, userId],
    )
    const conversationId = conv.rows[0]!.id
    const group = await client.query<{ id: string }>(
      `insert into groups (conversation_id, name, description, owner_id, invite_code)
       values ($1,$2,$3,$4, substr(md5(random()::text), 1, 10)) returning id`,
      [conversationId, input.title, input.description ?? null, userId],
    )
    const groupId = group.rows[0]!.id
    for (const participantId of unique) {
      const role = participantId === userId ? 'owner' : 'member'
      await client.query(
        `insert into conversation_participants (conversation_id, user_id, role) values ($1,$2,$3)
         on conflict (conversation_id, user_id) do nothing`,
        [conversationId, participantId, role],
      )
      await client.query(
        `insert into group_members (group_id, user_id, role) values ($1,$2,$3)
         on conflict (group_id, user_id) do nothing`,
        [groupId, participantId, role],
      )
    }
    await client.query(
      `insert into messages (conversation_id, sender_id, type, content, metadata)
       values ($1,$2,'system',$3,'{"kind":"group_created"}')`,
      [conversationId, userId, `${input.title} was created`],
    )
    return { conversationId, groupId }
  })
}

export async function setArchived(conversationId: string, userId: string, archived: boolean) {
  await assertMember(conversationId, userId)
  if (archived) {
    await one(
      `insert into conversation_archives (conversation_id, user_id) values ($1,$2)
       on conflict (conversation_id, user_id) do nothing returning id`,
      [conversationId, userId],
    )
  } else {
    await one(`delete from conversation_archives where conversation_id = $1 and user_id = $2 returning id`, [
      conversationId,
      userId,
    ])
  }
}

export async function setMuted(conversationId: string, userId: string, hours: number) {
  await assertMember(conversationId, userId)
  const until = hours > 0 ? new Date(Date.now() + hours * 3600_000) : null
  await one(
    `insert into conversation_settings (conversation_id, user_id, muted_until) values ($1,$2,$3)
     on conflict (conversation_id, user_id) do update set muted_until = excluded.muted_until, updated_at = now()
     returning id`,
    [conversationId, userId, until],
  )
  return until
}

export async function setFavorite(conversationId: string, userId: string, favorite: boolean) {
  await assertMember(conversationId, userId)
  if (favorite) {
    await one(
      `insert into conversation_favorites (conversation_id, user_id) values ($1,$2)
       on conflict do nothing returning id`,
      [conversationId, userId],
    )
  } else {
    await one(`delete from conversation_favorites where conversation_id = $1 and user_id = $2 returning id`, [
      conversationId,
      userId,
    ])
  }
}

export async function setPinned(conversationId: string, userId: string, pinned: boolean) {
  await assertMember(conversationId, userId)
  await one(`update conversation_participants set is_pinned = $3 where conversation_id = $1 and user_id = $2`, [
    conversationId,
    userId,
    pinned,
  ])
}

export async function markRead(conversationId: string, userId: string) {
  await one(
    `update conversation_participants set last_read_at = now()
     where conversation_id = $1 and user_id = $2 and (last_read_at is null or last_read_at < now())`,
    [conversationId, userId],
  )
}

export async function touchPreview(conversationId: string, preview: string, at: Date) {
  await one(
    `update conversations set last_message_at = $2, last_message_preview = $3 where id = $1`,
    [conversationId, at, truncate(preview, 120)],
  )
}

export async function addParticipant(conversationId: string, actorId: string, targetUserId: string) {
  const membership = await assertMember(conversationId, actorId)
  if (membership.role === 'member') {
    const group = await one<{ permissions: string | null }>(
      `select gp.value as permissions from groups g left join group_permissions gp on gp.group_id = g.id and gp.key = 'edit_members'
       where g.conversation_id = $1`,
      [conversationId],
    )
    if (group?.permissions !== 'all') throw forbidden('Only group admins can add members')
  }
  await withTransaction(async (client) => {
    await client.query(
      `insert into conversation_participants (conversation_id, user_id) values ($1,$2)
       on conflict (conversation_id, user_id) do update set left_at = null returning id`,
      [conversationId, targetUserId],
    )
    await client.query(
      `insert into group_members (group_id, user_id)
       select g.id, $2 from groups g where g.conversation_id = $1
       on conflict (group_id, user_id) do nothing`,
      [conversationId, targetUserId],
    )
  })
}

export async function removeParticipant(conversationId: string, actorId: string, targetUserId: string) {
  const membership = await assertMember(conversationId, actorId)
  const isSelf = actorId === targetUserId
  if (!isSelf && membership.role === 'member') throw forbidden('Only admins can remove members')
  if (!isSelf && membership.role === 'admin') {
    const target = await one<{ role: string }>(
      `select role from conversation_participants where conversation_id = $1 and user_id = $2`,
      [conversationId, targetUserId],
    )
    if (target?.role === 'owner') throw forbidden('The group owner cannot be removed')
  }
  await withTransaction(async (client) => {
    await client.query(
      `update conversation_participants set left_at = now() where conversation_id = $1 and user_id = $2`,
      [conversationId, targetUserId],
    )
    await client.query(
      `delete from group_members where group_id in (select id from groups where conversation_id = $1) and user_id = $2`,
      [conversationId, targetUserId],
    )
    await client.query(
      `insert into messages (conversation_id, sender_id, type, content, metadata) values ($1,$2,'system',$3,'{"kind":"member_removed"}')`,
      [conversationId, actorId, isSelf ? 'A member left' : 'A member was removed'],
    )
  })
}

export async function getConversationDetails(conversationId: string, userId: string) {
  const row = await one<{
    disappearing_seconds: number | null
    theme: string | null
    wallpaper: string | null
  }>(
    `select c.disappearing_seconds, cs.theme, cs.wallpaper
     from conversations c
     left join conversation_settings cs on cs.conversation_id = c.id and cs.user_id = $2
     where c.id = $1`,
    [conversationId, userId],
  )
  await assertMember(conversationId, userId)
  return {
    disappearingSeconds: row?.disappearing_seconds ?? null,
    theme: row?.theme ?? 'default',
    wallpaper: row?.wallpaper ?? 'default',
  }
}

export async function setChatTheme(conversationId: string, userId: string, patch: { theme?: string; wallpaper?: string }) {
  await assertMember(conversationId, userId)
  await one(
    `insert into conversation_settings (conversation_id, user_id, theme, wallpaper) values ($1,$2,$3,$4)
     on conflict (conversation_id, user_id) do update set
       theme = coalesce(excluded.theme, conversation_settings.theme),
       wallpaper = coalesce(excluded.wallpaper, conversation_settings.wallpaper),
       updated_at = now()
     returning id`,
    [conversationId, userId, patch.theme ?? null, patch.wallpaper ?? null],
  )
  return getConversationDetails(conversationId, userId)
}
