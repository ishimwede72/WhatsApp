import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { toggleReaction } from '@/lib/services/messages'
import { reactSchema } from '@/lib/validation/schemas'
import { assertMember } from '@/lib/services/conversations'
import { emitToRoom } from '@/lib/realtime/server'
import { getMessage } from '@/lib/services/messages'
import { notFound } from '@/lib/api/errors'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: reactSchema }, async (ctx) => {
  const message = await getMessage(ctx.auth.userId, ctx.params.messageId!)
  if (!message) throw notFound('Message not found')
  await assertMember(message.conversationId, ctx.auth.userId)
  const result = await toggleReaction(ctx.params.messageId!, ctx.auth.userId, ctx.body.emoji)
  await emitToRoom(result.conversationId, 'message:reacted', {
    conversationId: result.conversationId,
    messageId: ctx.params.messageId!,
    userId: ctx.auth.userId,
    emoji: result.emoji,
    action: result.action,
  })
  return ok({ action: result.action, emoji: result.emoji })
})
