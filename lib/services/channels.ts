import { many, one, query, withTransaction } from '@/lib/db'
import { conflict, forbidden, notFound } from '@/lib/api/errors'

export type ChannelSummary = {
  id: string
  name: string
  handle: string
  description: string | null
  category: string
  avatarUrl: string | null
  isVerified: boolean
  followerCount: number
  isFollowing: boolean
  isOwner: boolean
  muted: boolean
  lastUpdateAt: string | null
  unread: number
}

const SUMMARY = `
  select ch.id, ch.name, ch.handle, ch.description, ch.category, ch.is_verified, ch.owner_id,
         mf.storage_key as avatar_key,
         (select count(*) from channel_followers cf2 where cf2.channel_id = ch.id) as follower_count,
         exists(select 1 from channel_followers cf where cf.channel_id = ch.id and cf.user_id = $1) as is_following,
         coalesce((select cf.muted from channel_followers cf where cf.channel_id = ch.id and cf.user_id = $1), false) as muted,
         (select max(created_at) from channel_updates cu where cu.channel_id = ch.id and cu.deleted_at is null) as last_update_at,
         (select count(*) from channel_updates cu where cu.channel_id = ch.id and cu.deleted_at is null
            and cu.created_at > coalesce((select cf.last_read_at from channel_followers cf where cf.channel_id = ch.id and cf.user_id = $1), 'epoch'::timestamptz)) as unread
  from channels ch left join media_files mf on mf.id = ch.avatar_media_id
`

type Row = {
  id: string
  name: string
  handle: string
  description: string | null
  category: string
  is_verified: boolean
  owner_id: string
  avatar_key: string | null
  follower_count: string
  is_following: boolean
  muted: boolean
  last_update_at: Date | null
  unread: string
}

function map(row: Row, userId: string): ChannelSummary {
  return {
    id: row.id,
    name: row.name,
    handle: row.handle,
    description: row.description,
    category: row.category,
    avatarUrl: row.avatar_key ? `/api/media/by-key/${row.avatar_key}` : null,
    isVerified: row.is_verified,
    followerCount: Number(row.follower_count),
    isFollowing: row.is_following,
    isOwner: row.owner_id === userId,
    muted: row.muted,
    lastUpdateAt: row.last_update_at?.toISOString() ?? null,
    unread: Number(row.unread),
  }
}

export async function createChannel(
  userId: string,
  input: { name: string; handle: string; description?: string; category?: string },
) {
  const exists = await one(`select 1 from channels where handle = $1`, [input.handle])
  if (exists) throw conflict('That handle is already taken')
  const row = await one<{ id: string }>(
    `insert into channels (owner_id, name, handle, description, category, invite_code)
     values ($1,$2,$3,$4,$5, substr(md5(random()::text), 1, 10)) returning id`,
    [userId, input.name, input.handle, input.description ?? null, input.category ?? 'general'],
  )
  await query(`insert into channel_followers (channel_id, user_id) values ($1,$2)`, [row!.id, userId])
  return { id: row!.id }
}

export async function listFollowing(userId: string) {
  const rows = await many<Row>(`${SUMMARY} where exists(select 1 from channel_followers cf where cf.channel_id = ch.id and cf.user_id = $1) order by ch.name`, [userId])
  return rows.map((r) => map(r, userId))
}

export async function discoverChannels(userId: string, opts: { q?: string; category?: string; limit?: number }) {
  const params: unknown[] = [userId]
  const clauses: string[] = []
  if (opts.q) {
    params.push(`%${opts.q.replace(/[%_]/g, '')}%`)
    clauses.push(`(ch.name ilike $${params.length} or ch.handle ilike $${params.length} or ch.description ilike $${params.length})`)
  }
  if (opts.category && opts.category !== 'all') {
    params.push(opts.category)
    clauses.push(`ch.category = $${params.length}`)
  }
  params.push(opts.limit ?? 30)
  const rows = await many<Row>(
    `${SUMMARY} ${clauses.length ? `where ${clauses.join(' and ')}` : ''}
     order by follower_count desc, ch.created_at desc limit $${params.length}`,
    params,
  )
  return rows.map((r) => map(r, userId))
}

export async function getChannel(channelId: string, userId: string) {
  const rows = await many<Row>(`${SUMMARY} where ch.id = $2`, [userId, channelId])
  if (!rows[0]) throw notFound('Channel not found')
  return map(rows[0], userId)
}

export async function followChannel(channelId: string, userId: string, follow: boolean) {
  const channel = await one<{ id: string }>(`select id from channels where id = $1`, [channelId])
  if (!channel) throw notFound('Channel not found')
  if (follow) {
    await query(
      `insert into channel_followers (channel_id, user_id) values ($1,$2) on conflict (channel_id, user_id) do nothing`,
      [channelId, userId],
    )
  } else {
    await query(`delete from channel_followers where channel_id = $1 and user_id = $2`, [channelId, userId])
  }
  return { following: follow }
}

export async function setChannelMuted(channelId: string, userId: string, muted: boolean) {
  await query(`update channel_followers set muted = $3 where channel_id = $1 and user_id = $2`, [channelId, userId, muted])
  return { muted }
}

export async function listUpdates(channelId: string, userId: string, limit = 40) {
  const rows = await many<{
    id: string
    type: string
    content: string | null
    media_key: string | null
    created_at: Date
    author_name: string | null
    reactions: unknown
    poll: unknown
  }>(
    `select cu.id, cu.type, cu.content, mf.storage_key as media_key, cu.created_at, u.name as author_name,
            coalesce((select json_agg(json_build_object('emoji', e.emoji, 'count', e.cnt, 'reacted', e.reacted))
                      from (select cr.emoji, count(*) cnt, bool_or(cr.user_id = $2) reacted
                            from channel_reactions cr where cr.update_id = cu.id group by cr.emoji) e), '[]'::json) as reactions,
            (select json_build_object('question', cp.question, 'options', cp.options,
                    'votes', (select json_agg(json_build_object('index', v.option_index, 'count', v.cnt))
                              from (select option_index, count(*) cnt from channel_poll_votes where poll_id = cp.id group by option_index) v),
                    'myVote', (select option_index from channel_poll_votes where poll_id = cp.id and user_id = $2))
             from channel_polls cp where cp.update_id = cu.id) as poll
     from channel_updates cu
     left join users u on u.id = cu.author_id
     left join media_files mf on mf.id = cu.media_id
     where cu.channel_id = $1 and cu.deleted_at is null
     order by cu.created_at desc limit $3`,
    [channelId, userId, limit],
  )
  await query(
    `update channel_followers set last_read_at = now() where channel_id = $1 and user_id = $2`,
    [channelId, userId],
  )
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    content: r.content,
    mediaUrl: r.media_key ? `/api/media/by-key/${r.media_key}` : null,
    createdAt: r.created_at.toISOString(),
    authorName: r.author_name,
    reactions: r.reactions as { emoji: string; count: number; reacted: boolean }[],
    poll: r.poll as
      | { question: string; options: string[]; votes: { index: number; count: number }[] | null; myVote: number | null }
      | null,
  }))
}

async function assertChannelAdmin(channelId: string, userId: string) {
  const row = await one<{ owner_id: string }>(`select owner_id from channels where id = $1`, [channelId])
  if (!row) throw notFound('Channel not found')
  if (row.owner_id !== userId) throw forbidden('Only the channel owner can do this')
  return row
}

export async function publishUpdate(
  channelId: string,
  userId: string,
  input: { type: string; content?: string; mediaId?: string; poll?: { question: string; options: string[] } },
) {
  await assertChannelAdmin(channelId, userId)
  return withTransaction(async (client) => {
    const update = await client.query<{ id: string }>(
      `insert into channel_updates (channel_id, author_id, type, content, media_id) values ($1,$2,$3,$4,$5) returning id`,
      [channelId, userId, input.type, input.content ?? null, input.mediaId ?? null],
    )
    const updateId = update.rows[0]!.id
    if (input.type === 'poll' && input.poll) {
      await client.query(
        `insert into channel_polls (update_id, question, options) values ($1,$2,$3)`,
        [updateId, input.poll.question, JSON.stringify(input.poll.options)],
      )
    }
    return { updateId }
  })
}

export async function reactToUpdate(updateId: string, userId: string, emoji: string) {
  const existing = await one<{ id: string }>(
    `select id from channel_reactions where update_id = $1 and user_id = $2 and emoji = $3`,
    [updateId, userId, emoji],
  )
  if (existing) {
    await query(`delete from channel_reactions where id = $1`, [existing.id])
    return { action: 'remove' as const }
  }
  await query(`insert into channel_reactions (update_id, user_id, emoji) values ($1,$2,$3)`, [updateId, userId, emoji])
  return { action: 'add' as const }
}

export async function votePoll(updateId: string, userId: string, optionIndex: number) {
  const poll = await one<{ id: string; options: string[] }>(
    `select id, options from channel_polls where update_id = $1`,
    [updateId],
  )
  if (!poll) throw notFound('Poll not found')
  if (optionIndex < 0 || optionIndex >= poll.options.length) throw conflict('Invalid option')
  await query(
    `insert into channel_poll_votes (poll_id, user_id, option_index) values ($1,$2,$3)
     on conflict (poll_id, user_id) do update set option_index = excluded.option_index`,
    [poll.id, userId, optionIndex],
  )
  return { voted: true, optionIndex }
}

export async function channelAnalytics(channelId: string, userId: string) {
  await assertChannelAdmin(channelId, userId)
  const followers = await one<{ count: string }>(
    `select count(*) as count from channel_followers where channel_id = $1`,
    [channelId],
  )
  const growth = await many<{ day: string; count: string }>(
    `select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day, count(*) as count
     from channel_followers where channel_id = $1 group by 1 order by 1 desc limit 14`,
    [channelId],
  )
  const reactions = await many<{ emoji: string; count: string }>(
    `select cr.emoji, count(*) as count from channel_reactions cr
     join channel_updates cu on cu.id = cr.update_id where cu.channel_id = $1 group by cr.emoji order by count desc`,
    [channelId],
  )
  const updates = await one<{ count: string }>(
    `select count(*) as count from channel_updates where channel_id = $1 and deleted_at is null`,
    [channelId],
  )
  return {
    followers: Number(followers?.count ?? 0),
    updates: Number(updates?.count ?? 0),
    growth: growth.reverse().map((g) => ({ day: g.day, count: Number(g.count) })),
    reactions: reactions.map((r) => ({ emoji: r.emoji, count: Number(r.count) })),
  }
}

export async function updateChannel(
  channelId: string,
  userId: string,
  patch: { name?: string; description?: string; category?: string; avatarMediaId?: string | null },
) {
  await assertChannelAdmin(channelId, userId)
  await query(
    `update channels set name = coalesce($2,name), description = coalesce($3,description), category = coalesce($4,category),
            avatar_media_id = case when $5::text is null then avatar_media_id else $5::uuid end, updated_at = now()
     where id = $1`,
    [channelId, patch.name ?? null, patch.description ?? null, patch.category ?? null, patch.avatarMediaId ?? null],
  )
  return getChannel(channelId, userId)
}

export async function listCategories() {
  const rows = await many<{ category: string; count: string }>(
    `select category, count(*) as count from channels group by category order by count desc`,
    [],
  )
  return rows.map((r) => ({ category: r.category, count: Number(r.count) }))
}

export async function listFollowers(channelId: string, viewerId: string) {
  const channel = await one<{ owner_id: string }>(`select owner_id from channels where id = $1`, [channelId])
  if (!channel) throw notFound('Channel not found')
  const isOwner = channel.owner_id === viewerId
  const rows = await many<{ user_id: string; name: string; created_at: Date; avatar_key: string | null }>(
    `select cf.user_id, u.name, cf.created_at, mf.storage_key as avatar_key
     from channel_followers cf join users u on u.id = cf.user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where cf.channel_id = $1 order by cf.created_at desc limit ${isOwner ? '200' : '0'}`,
    [channelId],
  )
  return { isOwner, followers: rows.map((r) => ({ id: r.user_id, name: r.name, since: r.created_at.toISOString(), avatarUrl: r.avatar_key ? `/api/media/by-key/${r.avatar_key}` : null })) }
}

export async function channelMedia(channelId: string, userId: string) {
  const rows = await many<{ id: string; media_key: string; type: string; created_at: Date; original_name: string }>(
    `select cu.id, mf.storage_key as media_key, cu.type, cu.created_at, mf.original_name
     from channel_updates cu join media_files mf on mf.id = cu.media_id
     where cu.channel_id = $1 and cu.deleted_at is null order by cu.created_at desc limit 120`,
    [channelId],
  )
  void userId
  return rows.map((r) => ({ updateId: r.id, url: `/api/media/by-key/${r.media_key}`, name: r.original_name, type: r.type, createdAt: r.created_at.toISOString() }))
}

export async function channelPolls(channelId: string, userId: string) {
  const rows = await many<{ update_id: string; question: string; options: string[]; created_at: Date }>(
    `select cp.update_id, cp.question, cp.options, cu.created_at from channel_polls cp
     join channel_updates cu on cu.id = cp.update_id where cu.channel_id = $1 order by cu.created_at desc`,
    [channelId],
  )
  void userId
  return rows.map((r) => ({ updateId: r.update_id, question: r.question, options: r.options, createdAt: r.created_at.toISOString() }))
}
