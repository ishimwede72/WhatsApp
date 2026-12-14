import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { assertMember } from '@/lib/services/conversations'
import { createMessage, listMessages } from '@/lib/services/messages'
import { sendMessageSchema } from '@/lib/validation/schemas'
import { emitToRoom } from '@/lib/realtime/server'
import { forbidden } from '@/lib/api/errors'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const conversationId = ctx.query.get('conversationId')
  if (!conversationId) throw forbidden('conversationId is required')
  await assertMember(conversationId, ctx.auth.userId)
  const limit = Number(ctx.query.get('limit') ?? 40)
  const { messages, nextCursor, hasMore } = await listMessages({
    conversationId,
    viewerId: ctx.auth.userId,
    before: ctx.query.get('before'),
    after: ctx.query.get('after'),
    limit: Number.isFinite(limit) ? limit : 40,
  })
  return ok(messages, { meta: { nextCursor, hasMore } })
})

export const POST = withApi(
  { auth: 'required', body: sendMessageSchema, limit: { limit: 120, windowMs: 60_000 } },
  async (ctx) => {
    await assertMember(ctx.body.conversationId, ctx.auth.userId)
    const participants = ctx.query.get('_') // unused, kept explicit
    void participants
    const { message, duplicate } = await createMessage({
      conversationId: ctx.body.conversationId,
      senderId: ctx.auth.userId,
      type: ctx.body.type,
      content: ctx.body.content ?? null,
      clientNonce: ctx.body.clientNonce,
      replyToId: ctx.body.replyToId,
      attachmentIds: ctx.body.attachmentIds,
      metadata: ctx.body.metadata,
    })
    if (!duplicate) {
      await emitToRoom(ctx.body.conversationId, 'message:new', {
        conversationId: ctx.body.conversationId,
        message,
      })
    }
    return ok(message, { status: duplicate ? 200 : 201 })
  },
)
