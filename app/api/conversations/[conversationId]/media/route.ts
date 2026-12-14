import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getConversationForUser } from '@/lib/services/conversations'
import { sharedMedia } from '@/lib/services/search'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const id = ctx.params.conversationId!
  await getConversationForUser(id, ctx.auth.userId)
  const kind = ctx.query.get('kind') ?? undefined
  const items = await sharedMedia(id, ctx.auth.userId, kind ?? undefined)
  return ok(items, { meta: { count: items.length, kind: kind ?? 'all' } })
})
