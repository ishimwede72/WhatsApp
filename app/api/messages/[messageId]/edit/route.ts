import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { editMessage } from '@/lib/services/messages'
import { editMessageSchema } from '@/lib/validation/schemas'
import { emitToRoom } from '@/lib/realtime/server'

export const runtime = 'nodejs'

export const PATCH = withApi({ auth: 'required', body: editMessageSchema }, async (ctx) => {
  const message = await editMessage(ctx.params.messageId!, ctx.auth.userId, ctx.body.content)
  await emitToRoom(message.conversationId, 'message:edited', { conversationId: message.conversationId, message })
  return ok(message)
})
