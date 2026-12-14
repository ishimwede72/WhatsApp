import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { notFound } from '@/lib/api/errors'
import { getConversation } from '@/lib/services/ai'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const conversation = await getConversation(ctx.auth.userId, ctx.params.conversationId!)
  if (!conversation) throw notFound('Conversation not found')
  return ok(conversation)
})
