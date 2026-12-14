import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { forwardMessage } from '@/lib/services/messages'
import { forwardSchema } from '@/lib/validation/schemas'
import { assertMember } from '@/lib/services/conversations'
import { emitToRoom } from '@/lib/realtime/server'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: forwardSchema }, async (ctx) => {
  for (const conversationId of ctx.body.conversationIds) {
    await assertMember(conversationId, ctx.auth.userId)
  }
  const results = await forwardMessage(ctx.params.messageId!, ctx.auth.userId, ctx.body.conversationIds)
  for (const result of results) {
    await emitToRoom(result.conversationId, 'message:new', {
      conversationId: result.conversationId,
      message: result.message,
    })
  }
  return ok({ forwarded: results.length })
})
