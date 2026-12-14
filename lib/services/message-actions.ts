import { many, one, query } from '@/lib/db'
import { forbidden, notFound } from '@/lib/api/errors'

export async function assertMessageAccess(messageId: string, userId: string) {
  const row = await one<{ id: string; conversation_id: string; sender_id: string }>(
    `select m.id, m.conversation_id, m.sender_id from messages m
     join conversation_participants cp on cp.conversation_id = m.conversation_id and cp.user_id = $2
     where m.id = $1 and m.deleted_at is null`,
    [messageId, userId],
  )
  if (!row) throw notFound('Message not found')
  return row
}

export async function starMessage(messageId: string, userId: string, starred: boolean) {
  await assertMessageAccess(messageId, userId)
  if (starred) {
    await query(
      `insert into starred_messages (user_id, message_id) values ($1,$2) on conflict do nothing`,
      [userId, messageId],
    )
  } else {
    await query(`delete from starred_messages where user_id = $1 and message_id = $2`, [userId, messageId])
  }
  return { starred }
}

export async function pinMessage(conversationId: string, messageId: string, userId: string, pinned: boolean) {
  const access = await assertMessageAccess(messageId, userId)
  if (access.conversation_id !== conversationId) throw forbidden('Message is not in this conversation')
  if (pinned) {
    await query(
      `insert into message_pins (conversation_id, message_id, pinned_by) values ($1,$2,$3)
       on conflict (conversation_id, message_id) do nothing`,
      [conversationId, messageId, userId],
    )
  } else {
    await query(`delete from message_pins where conversation_id = $1 and message_id = $2`, [conversationId, messageId])
  }
  return { pinned }
}

export async function listPins(conversationId: string, userId: string) {
  return many<{ message_id: string; content: string | null; pinned_at: Date; name: string | null }>(
    `select mp.message_id, m.content, mp.created_at as pinned_at, u.name
     from message_pins mp
     join messages m on m.id = mp.message_id
     join conversation_participants cp on cp.conversation_id = mp.conversation_id and cp.user_id = $2
     left join users u on u.id = mp.pinned_by
     where mp.conversation_id = $1 and m.deleted_at is null order by mp.created_at desc`,
    [conversationId, userId],
  )
}

export async function scheduleMessage(
  userId: string,
  input: { conversationId: string; content: string; scheduledFor: string },
) {
  const member = await one(`select 1 from conversation_participants where conversation_id = $1 and user_id = $2`, [
    input.conversationId,
    userId,
  ])
  if (!member) throw forbidden('You are not part of this conversation')
  const when = new Date(input.scheduledFor)
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 30_000) {
    throw forbidden('Scheduled time must be at least 30 seconds in the future')
  }
  const row = await one<{ id: string }>(
    `insert into scheduled_messages (conversation_id, sender_id, content, scheduled_for) values ($1,$2,$3,$4) returning id`,
    [input.conversationId, userId, input.content, when],
  )
  return { id: row!.id, scheduledFor: when.toISOString() }
}

export async function cancelScheduled(userId: string, scheduledId: string) {
  const row = await one<{ id: string }>(
    `update scheduled_messages set status = 'cancelled' where id = $1 and sender_id = $2 and status = 'scheduled' returning id`,
    [scheduledId, userId],
  )
  if (!row) throw notFound('Scheduled message not found')
  return { cancelled: true }
}

export async function markUnread(conversationId: string, messageId: string, userId: string) {
  await assertMessageAccess(messageId, userId)
  await query(
    `update conversation_participants set last_read_message_id = null, last_read_at = null
     where conversation_id = $1 and user_id = $2`,
    [conversationId, userId],
  )
  return { unread: true }
}

export async function addReaction(messageId: string, userId: string, emoji: string) {
  await assertMessageAccess(messageId, userId)
  const existing = await one<{ id: string }>(
    `select id from message_reactions where message_id = $1 and user_id = $2 and emoji = $3`,
    [messageId, userId, emoji],
  )
  if (existing) {
    await query(`delete from message_reactions where id = $1`, [existing.id])
    return { action: 'removed' as const }
  }
  await query(`insert into message_reactions (message_id, user_id, emoji) values ($1,$2,$3)`, [
    messageId,
    userId,
    emoji,
  ])
  return { action: 'added' as const }
}

export async function markDelivered(conversationId: string, userId: string) {
  await query(
    `insert into message_receipts (message_id, user_id, delivered_at)
     select m.id, $2, now() from messages m
     where m.conversation_id = $1 and m.sender_id <> $2 and m.deleted_at is null
       and not exists(select 1 from message_receipts r where r.message_id = m.id and r.user_id = $2)
     on conflict do nothing`,
    [conversationId, userId],
  )
  return { ok: true }
}

export async function typingState(conversationId: string, userId: string) {
  const { emitToRoom } = await import('@/lib/realtime/server')
  const user = await one<{ name: string }>(`select name from users where id = $1`, [userId])
  await emitToRoom(conversationId, 'message:typing', { conversationId, userId, name: user?.name ?? '' })
  return { ok: true }
}
