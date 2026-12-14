import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { starredMessages } from '@/lib/services/search'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const items = await starredMessages(ctx.auth.userId, ctx.query.get('conversationId') ?? undefined)
  return ok(items, { meta: { count: items.length } })
})
