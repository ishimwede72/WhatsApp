import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getConversationForUser } from '@/lib/services/conversations'
import { pinnedMessages } from '@/lib/services/search'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const id = ctx.params.conversationId!
  await getConversationForUser(id, ctx.auth.userId)
  return ok(await pinnedMessages(id, ctx.auth.userId))
})
