import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getConversationForUser } from '@/lib/services/conversations'
import { emitToConversation } from '@/lib/realtime/server'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required' }, async (ctx) => {
  const id = ctx.params.conversationId!
  await getConversationForUser(id, ctx.auth.userId)
  const name = ctx.auth.user.name
  await emitToConversation(id, 'message:typing', { conversationId: id, userId: ctx.auth.userId, name }, ctx.auth.userId)
  return ok({ typing: true })
})
