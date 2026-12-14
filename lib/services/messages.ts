import { many, one, withTransaction } from '@/lib/db'
import { forbidden, notFound, unprocessable } from '@/lib/api/errors'
import { encodeCursor, decodeCursor } from '@/lib/utils/cursor'

export type MessageDTO = {
  id: string
  conversationId: string
  sender: { id: string; name: string; avatarUrl: string | null } | null
  type: string
  content: string | null
  metadata: Record<string, unknown>
  replyTo: { id: string; content: string | null; senderName: string | null } | null
  attachments: { id: string; url: string; kind: string; name: string; mimeType: string; size: number }[]
  reactions: { emoji: string; count: number; reacted: boolean }[]
  deliveredCount: number
  readCount: number
  editedAt: string | null
  deleted: boolean
  isPinned: boolean
  isStarred: boolean
  createdAt: string
  clientNonce: string | null
}

type MessageRow = {
  id: string
  conversation_id: string
  sender_id: string | null
  sender_name: string | null
  sender_avatar_key: string | null
  type: string
  content: string | null
  metadata: Record<string, unknown>
  created_at: Date
  edited_at: Date | null
  deleted_at: Date | null
  is_pinned: boolean
  client_nonce: string | null
  reply_to_id: string | null
  reply_content: string | null
  reply_sender_name: string | null
  attachments: unknown
  reactions: unknown
  delivered_count: string
  read_count: string
  is_starred: boolean
}

const SELECT = `
  select m.id, m.conversation_id, m.sender_id, u.name as sender_name, mf.storage_key as sender_avatar_key,
         m.type, m.content, m.metadata, m.created_at, m.edited_at, m.deleted_at, m.is_pinned, m.client_nonce,
         r.id as reply_to_id, r.content as reply_content, ru.name as reply_sender_name,
         coalesce((select json_agg(json_build_object('id', ma.id, 'key', mf2.storage_key, 'kind', ma.kind,
                    'name', mf2.original_name, 'mime', mf2.mime_type, 'size', mf2.size_bytes) order by ma.position)
                   from message_attachments ma join media_files mf2 on mf2.id = ma.media_id
                   where ma.message_id = m.id), '[]'::json) as attachments,
         coalesce((select json_agg(json_build_object('emoji', t.emoji, 'count', t.cnt, 'reacted', t.reacted))
                   from (select mr.emoji, count(*) as cnt, bool_or(mr.user_id = $1) as reacted
                         from message_reactions mr where mr.message_id = m.id
                         group by mr.emoji order by min(mr.created_at)) t), '[]'::json) as reactions,
         (select count(*) from message_receipts mrc where mrc.message_id = m.id and mrc.delivered_at is not null) as delivered_count,
         (select count(*) from message_receipts mrc where mrc.message_id = m.id and mrc.read_at is not null) as read_count,
         exists(select 1 from starred_messages sm where sm.message_id = m.id and sm.user_id = $1) as is_starred
  from messages m
  left join users u on u.id = m.sender_id
  left join media_files mf on mf.id = u.avatar_media_id
  left join messages r on r.id = m.reply_to_id
  left join users ru on ru.id = r.sender_id
  where m.conversation_id = $2
`

function map(row: MessageRow): MessageDTO {
  const attachments = Array.isArray(row.attachments)
    ? (row.attachments as { id: string; key: string; kind: string; name: string; mime: string; size: string }[])
    : []
  const reactions = Array.isArray(row.reactions)
    ? (row.reactions as { emoji: string; count: string; reacted: boolean }[])
    : []
  const deleted = Boolean(row.deleted_at)
  return {
    id: row.id,
    conversationId: row.conversation_id,
    sender: row.sender_id
      ? {
          id: row.sender_id,
          name: row.sender_name ?? 'Unknown',
          avatarUrl: row.sender_avatar_key ? `/api/media/by-key/${row.sender_avatar_key}` : null,
        }
      : null,
    type: row.type,
    content: deleted ? null : row.content,
    metadata: deleted ? {} : row.metadata ?? {},
    replyTo: row.reply_to_id
      ? { id: row.reply_to_id, content: row.reply_content, senderName: row.reply_sender_name }
      : null,
    attachments: deleted
      ? []
      : attachments.map((a) => ({
          id: a.id,
          url: `/api/media/by-key/${a.key}`,
          kind: a.kind,
          name: a.name,
          mimeType: a.mime,
          size: Number(a.size),
        })),
    reactions: reactions.map((r) => ({ emoji: r.emoji, count: Number(r.count), reacted: r.reacted })),
    deliveredCount: Number(row.delivered_count),
    readCount: Number(row.read_count),
    editedAt: row.edited_at?.toISOString() ?? null,
    deleted,
    isPinned: row.is_pinned,
    isStarred: row.is_starred,
    createdAt: row.created_at.toISOString(),
    clientNonce: row.client_nonce,
  }
}

export async function listMessages(opts: {
  conversationId: string
  viewerId: string
  before?: string | null
  after?: string | null
  limit?: number
  aroundMessageId?: string
}) {
  const limit = Math.min(opts.limit ?? 40, 100)
  const clauses: string[] = []
  const params: unknown[] = [opts.viewerId, opts.conversationId]
  if (opts.before) {
    const cur = decodeCursor(opts.before)
    if (cur) {
      params.push(cur.at, cur.id)
      clauses.push(`(m.created_at, m.id) < ($3::timestamptz, $4::uuid)`)
    }
  }
  if (opts.after) {
    const cur = decodeCursor(opts.after)
    if (cur) {
      params.push(cur.at, cur.id)
      clauses.push(`(m.created_at, m.id) > ($${params.length - 1}::timestamptz, $${params.length}::uuid)`)
    }
  }
  if (opts.aroundMessageId) {
    params.push(opts.aroundMessageId)
    clauses.push(`m.created_at >= coalesce((select created_at from messages where id = $${params.length}), now()) - interval '1 day'`)
  }
  params.push(limit + 1)
  const order = opts.after ? 'asc' : 'desc'
  const rows = await many<MessageRow>(
    `${SELECT} ${clauses.length ? `and ${clauses.join(' and ')}` : ''}
     order by m.created_at ${order}, m.id ${order} limit $${params.length}`,
    params,
  )
  const hasMore = rows.length > limit
  const slice = hasMore ? rows.slice(0, limit) : rows
  const messages = slice.map(map)
  if (!opts.after) messages.reverse()
  const nextCursor = hasMore
    ? encodeCursor(slice[slice.length - 1]!.created_at, slice[slice.length - 1]!.id)
    : null
  return { messages, nextCursor, hasMore }
}

export async function getMessage(viewerId: string, messageId: string) {
  const rows = await many<MessageRow>(`${SELECT} and m.id = $3 limit 1`, [viewerId, '00000000-0000-0000-0000-000000000000', messageId])
  if (rows[0]) return map(rows[0])
  // conversationId unknown: look it up first (authorization happens in the service layer)
  const row = await one<{ conversation_id: string }>(`select conversation_id from messages where id = $1`, [messageId])
  if (!row) return null
  const found = await many<MessageRow>(`${SELECT} and m.id = $3 limit 1`, [viewerId, row.conversation_id, messageId])
  return found[0] ? map(found[0]) : null
}

export async function createMessage(opts: {
  conversationId: string
  senderId: string
  type: string
  content?: string | null
  clientNonce: string
  replyToId?: string | null
  attachmentIds?: string[]
  metadata?: Record<string, unknown>
}) {
  const existing = await one<{ id: string }>(
    `select id from messages where sender_id = $1 and client_nonce = $2`,
    [opts.senderId, opts.clientNonce],
  )
  if (existing) {
    const msg = await getMessage(opts.senderId, existing.id)
    return { message: msg!, duplicate: true }
  }
  if (!opts.content?.trim() && !opts.attachmentIds?.length && opts.type === 'text') {
    throw unprocessable('Message is empty')
  }
  {
    // Group admins can restrict posting to admins only; enforce it server-side, never in the UI alone.
    const { isPostingRestricted } = await import('./groups')
    if (await isPostingRestricted(opts.conversationId, opts.senderId)) {
      throw forbidden('Only admins can post in this group')
    }
  }
  if (opts.content && opts.content.length > 8000) throw forbidden('Message too long')

  const messageId = await withTransaction(async (client) => {
    const inserted = await client.query<{ id: string; created_at: Date }>(
      `insert into messages (conversation_id, sender_id, type, content, client_nonce, reply_to_id, metadata)
       values ($1,$2,$3,$4,$5,$6,$7) returning id, created_at`,
      [
        opts.conversationId,
        opts.senderId,
        opts.type,
        opts.content ?? null,
        opts.clientNonce,
        opts.replyToId ?? null,
        JSON.stringify(opts.metadata ?? {}),
      ],
    )
    const id = inserted.rows[0]!.id
    if (opts.attachmentIds?.length) {
      const owned = await client.query<{ id: string; kind: string }>(
        `select id, kind from media_files where id = any($1::uuid[]) and owner_id = $2 and deleted_at is null`,
        [opts.attachmentIds, opts.senderId],
      )
      let position = 0
      for (const media of owned.rows) {
        await client.query(
          `insert into message_attachments (message_id, media_id, kind, position) values ($1,$2,$3,$4)`,
          [id, media.id, media.kind, position++],
        )
      }
    }
    // Receipt rows for every other participant (drives delivered/read ticks).
    await client.query(
      `insert into message_receipts (message_id, user_id)
       select $1, cp.user_id from conversation_participants cp
       where cp.conversation_id = $2 and cp.user_id <> $3 and cp.left_at is null
       on conflict do nothing`,
      [id, opts.conversationId, opts.senderId],
    )
    const preview =
      opts.type === 'text'
        ? opts.content ?? ''
        : opts.type === 'image'
          ? '📷 Photo'
          : opts.type === 'video'
            ? '🎥 Video'
            : opts.type === 'voice'
              ? '🎤 Voice message'
              : opts.type === 'document'
                ? '📄 Document'
                : opts.type
    await client.query(
      `update conversations set last_message_at = $2, last_message_preview = $3 where id = $1`,
      [opts.conversationId, inserted.rows[0]!.created_at, preview.slice(0, 120)],
    )
    await client.query(
      `update conversation_participants set last_delivered_at = now(), last_read_at = greatest(coalesce(last_read_at, now()), now())
       where conversation_id = $1 and user_id = $2`,
      [opts.conversationId, opts.senderId],
    )
    return id
  })
  const message = (await getMessage(opts.senderId, messageId))!
  return { message, duplicate: false }
}

export async function editMessage(messageId: string, userId: string, content: string) {
  const row = await one<{ sender_id: string; content: string | null; conversation_id: string }>(
    `select sender_id, content, conversation_id from messages where id = $1 and deleted_at is null`,
    [messageId],
  )
  if (!row) throw notFound('Message not found')
  if (row.sender_id !== userId) throw forbidden('You can only edit your own messages')
  await withTransaction(async (client) => {
    await client.query(`insert into message_edits (message_id, previous_content, edited_by) values ($1,$2,$3)`, [
      messageId,
      row.content,
      userId,
    ])
    await client.query(`update messages set content = $2, edited_at = now() where id = $1`, [messageId, content])
  })
  return (await getMessage(userId, messageId))!
}

export async function deleteMessage(messageId: string, userId: string, forEveryone: boolean) {
  const row = await one<{ sender_id: string; conversation_id: string }>(
    `select sender_id, conversation_id from messages where id = $1`,
    [messageId],
  )
  if (!row) throw notFound('Message not found')
  if (forEveryone && row.sender_id !== userId) {
    const membership = await one<{ role: string }>(
      `select role from conversation_participants where conversation_id = $1 and user_id = $2`,
      [row.conversation_id, userId],
    )
    if (!membership || membership.role === 'member') throw forbidden('Only admins can delete for everyone')
  }
  await one(
    `update messages set deleted_at = now(), deleted_for_all = $2, content = case when $2 then null else content end where id = $1 returning id`,
    [messageId, forEveryone],
  )
  return { conversationId: row.conversation_id, forEveryone }
}

export async function toggleReaction(messageId: string, userId: string, emoji: string) {
  const existing = await one<{ id: string }>(
    `select id from message_reactions where message_id = $1 and user_id = $2 and emoji = $3`,
    [messageId, userId, emoji],
  )
  const message = await one<{ conversation_id: string }>(`select conversation_id from messages where id = $1`, [messageId])
  if (!message) throw notFound('Message not found')
  if (existing) {
    await one(`delete from message_reactions where id = $1 returning id`, [existing.id])
    return { action: 'remove' as const, conversationId: message.conversation_id, emoji }
  }
  await one(
    `insert into message_reactions (message_id, user_id, emoji) values ($1,$2,$3) returning id`,
    [messageId, userId, emoji],
  )
  return { action: 'add' as const, conversationId: message.conversation_id, emoji }
}

export async function togglePin(conversationId: string, messageId: string, userId: string, pinned: boolean) {
  if (pinned) {
    await one(
      `insert into message_pins (conversation_id, message_id, pinned_by) values ($1,$2,$3)
       on conflict (conversation_id, message_id) do nothing returning id`,
      [conversationId, messageId, userId],
    )
    await one(`update messages set is_pinned = true where id = $1 returning id`, [messageId])
  } else {
    await one(`delete from message_pins where conversation_id = $1 and message_id = $2 returning id`, [
      conversationId,
      messageId,
    ])
    await one(`update messages set is_pinned = false where id = $1 returning id`, [messageId])
  }
}

export async function toggleStar(messageId: string, userId: string, starred: boolean) {
  if (starred) {
    await one(
      `insert into starred_messages (user_id, message_id) values ($1,$2) on conflict do nothing returning id`,
      [userId, messageId],
    )
  } else {
    await one(`delete from starred_messages where user_id = $1 and message_id = $2 returning id`, [userId, messageId])
  }
}

export async function forwardMessage(messageId: string, userId: string, conversationIds: string[]) {
  const original = await getMessage(userId, messageId)
  if (!original) throw notFound('Message not found')
  const results: { conversationId: string; message: MessageDTO }[] = []
  for (const conversationId of conversationIds) {
    const { message } = await createMessage({
      conversationId,
      senderId: userId,
      type: original.type,
      content: original.content,
      clientNonce: `fwd-${messageId}-${conversationId}-${userId}-${Date.now()}`,
      metadata: { forwardedFrom: original.sender?.name ?? 'unknown', forwardedMessageId: messageId },
    })
    results.push({ conversationId, message })
  }
  return results
}

export async function markDelivered(conversationId: string, userId: string, messageIds: string[]) {
  await one(
    `update message_receipts set delivered_at = coalesce(delivered_at, now())
     where user_id = $1 and message_id = any($2::uuid[])`,
    [userId, messageIds],
  )
  await one(
    `update conversation_participants set last_delivered_at = now() where conversation_id = $1 and user_id = $2`,
    [conversationId, userId],
  )
}

export async function markReadReceipts(conversationId: string, userId: string, messageIds: string[]) {
  const privacy = await one<{ read_receipts: boolean }>(
    `select read_receipts from privacy_settings where user_id = $1`,
    [userId],
  )
  await one(
    `update message_receipts set read_at = coalesce(read_at, now()), delivered_at = coalesce(delivered_at, now())
     where user_id = $1 and message_id = any($2::uuid[])`,
    [userId, messageIds],
  )
  await one(
    `update conversation_participants set last_read_at = now() where conversation_id = $1 and user_id = $2`,
    [conversationId, userId],
  )
  return { receiptsShared: privacy?.read_receipts ?? true }
}

export async function searchMessages(opts: {
  userId: string
  q: string
  conversationId?: string
  senderId?: string
  from?: string
  to?: string
  limit?: number
}) {
  const params: unknown[] = [opts.userId, `%${opts.q.replace(/[%_]/g, '')}%`]
  const clauses = [`m.deleted_at is null`, `m.content ilike $2`]
  if (opts.conversationId) {
    params.push(opts.conversationId)
    clauses.push(`m.conversation_id = $${params.length}`)
  }
  if (opts.senderId) {
    params.push(opts.senderId)
    clauses.push(`m.sender_id = $${params.length}`)
  }
  if (opts.from) {
    params.push(opts.from)
    clauses.push(`m.created_at >= $${params.length}`)
  }
  if (opts.to) {
    params.push(opts.to)
    clauses.push(`m.created_at <= $${params.length}`)
  }
  params.push(Math.min(opts.limit ?? 20, 50))
  const rows = await many<{
    id: string
    conversation_id: string
    content: string
    created_at: Date
    sender_name: string | null
    conversation_title: string | null
    conv_type: string
    other_name: string | null
  }>(
    `select m.id, m.conversation_id, m.content, m.created_at, u.name as sender_name, c.title as conversation_title,
            c.type as conv_type,
            (select u2.name from conversation_participants p join users u2 on u2.id = p.user_id
              where p.conversation_id = c.id and p.user_id <> $1 limit 1) as other_name
     from messages m
     join conversations c on c.id = m.conversation_id
     join conversation_participants cp on cp.conversation_id = c.id and cp.user_id = $1 and cp.left_at is null
     left join users u on u.id = m.sender_id
     where ${clauses.join(' and ')}
     order by m.created_at desc limit $${params.length}`,
    params,
  )
  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    conversationTitle: r.conv_type === 'direct' ? r.other_name ?? 'Direct chat' : r.conversation_title ?? 'Group',
    content: r.content,
    senderName: r.sender_name,
    createdAt: r.created_at.toISOString(),
  }))
}

export async function unreadCount(userId: string) {
  const row = await one<{ count: string }>(
    `select count(*) as count from messages m
     join conversation_participants cp on cp.conversation_id = m.conversation_id and cp.user_id = $1
     left join conversation_settings cs on cs.conversation_id = cp.conversation_id and cs.user_id = $1
     where m.sender_id <> $1 and m.deleted_at is null
       and m.created_at > coalesce(cp.last_read_at, 'epoch'::timestamptz)
       and cp.left_at is null
       and (cs.muted_until is null or cs.muted_until <= now())`,
    [userId],
  )
  return Number(row?.count ?? 0)
}

export async function listScheduled(userId: string) {
  const rows = await many<{
    id: string
    conversation_id: string
    content: string
    scheduled_for: Date
    status: string
    created_at: Date
  }>(
    `select id, conversation_id, content, scheduled_for, status, created_at
     from scheduled_messages where sender_id = $1 order by scheduled_for asc`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    content: r.content,
    scheduledFor: r.scheduled_for.toISOString(),
    status: r.status,
    createdAt: r.created_at.toISOString(),
  }))
}

export async function messageReceipts(messageId: string) {
  const delivered = await many<{ userId: string; name: string; at: string }>(
    `select mr.user_id as "userId", u.name, mr.delivered_at as at
     from message_receipts mr join users u on u.id = mr.user_id
     where mr.message_id = $1 and mr.delivered_at is not null order by mr.delivered_at`,
    [messageId],
  ).catch(() => [])
  const read = await many<{ userId: string; name: string; at: string }>(
    `select mr.user_id as "userId", u.name, mr.read_at as at
     from message_receipts mr join users u on u.id = mr.user_id
     where mr.message_id = $1 and mr.read_at is not null order by mr.read_at`,
    [messageId],
  ).catch(() => [])
  return { delivered, read }
}
