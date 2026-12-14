import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { notFound } from '@/lib/api/errors'
import { assertMember, getConversationForUser, getParticipants } from '@/lib/services/conversations'
import { query } from '@/lib/db'
import { z } from 'zod'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const conversationId = ctx.params.conversationId!
  await assertMember(conversationId, ctx.auth.userId)
  const conversation = await getConversationForUser(conversationId, ctx.auth.userId)
  if (!conversation) throw notFound('Conversation not found')
  const participants = await getParticipants(conversationId)
  return ok({
    conversation,
    participants: participants.map((p) => ({
      id: p.user_id,
      name: p.name,
      role: p.role,
      about: p.about,
      presence: p.presence,
      avatarUrl: p.avatar_key ? `/api/media/by-key/${p.avatar_key}` : null,
    })),
  })
})

const patchSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).optional(),
})

export const PATCH = withApi({ auth: 'required', body: patchSchema }, async (ctx) => {
  const conversationId = ctx.params.conversationId!
  const membership = await assertMember(conversationId, ctx.auth.userId)
  if (membership.role === 'member') throw notFound('Only group admins can change group details')
  await query(
    `update conversations set title = coalesce($2, title), description = coalesce($3, description), updated_at = now() where id = $1`,
    [conversationId, ctx.body.title ?? null, ctx.body.description ?? null],
  )
  await query(`update groups set name = coalesce($2, name), description = coalesce($3, description) where conversation_id = $1`, [
    conversationId,
    ctx.body.title ?? null,
    ctx.body.description ?? null,
  ])
  const { emitToRoom } = await import('@/lib/realtime/server')
  await emitToRoom(conversationId, 'conversation:updated', { conversationId })
  const conversation = await getConversationForUser(conversationId, ctx.auth.userId)
  return ok(conversation)
})
