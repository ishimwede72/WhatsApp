import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { reactSchema } from '@/lib/validation/schemas'
import { addReaction } from '@/lib/services/message-actions'
import { emitToRoom } from '@/lib/realtime/server'
import { assertMessageAccess } from '@/lib/services/message-actions'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: reactSchema }, async (ctx) => {
  const message = await assertMessageAccess(ctx.params.messageId!, ctx.auth.userId)
  const result = await addReaction(ctx.params.messageId!, ctx.auth.userId, ctx.body.emoji)
  await emitToRoom(message.conversation_id, 'message:reacted', {
    conversationId: message.conversation_id,
    messageId: ctx.params.messageId!,
    userId: ctx.auth.userId,
    emoji: ctx.body.emoji,
    action: result.action === 'added' ? 'add' : 'remove',
  })
  return ok(result)
})
