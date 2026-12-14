import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { deleteMessage } from '@/lib/services/messages'
import { emitToRoom } from '@/lib/realtime/server'

export const runtime = 'nodejs'

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  const forEveryone = ctx.query.get('scope') !== 'me'
  const result = await deleteMessage(ctx.params.messageId!, ctx.auth.userId, forEveryone)
  if (forEveryone) {
    await emitToRoom(result.conversationId, 'message:deleted', {
      conversationId: result.conversationId,
      messageId: ctx.params.messageId!,
      forEveryone: true,
    })
  }
  return ok({ deleted: true, forEveryone })
})
