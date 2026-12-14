import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { deleteStatus, getStatus, listStatusFeed } from '@/lib/services/status'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  // `/api/status/feed` is a legacy alias for the feed collection; keep it working for old clients.
  if (ctx.params.statusId === 'feed') {
    const scopeParam = ctx.query.get('scope') ?? 'recent'
    const scope = (['recent', 'viewed', 'mine', 'archive'] as const).includes(scopeParam as never)
      ? (scopeParam as 'recent' | 'viewed' | 'mine' | 'archive')
      : 'recent'
    const items = await listStatusFeed(ctx.auth.userId, scope)
    return ok(items, { meta: { count: items.length, scope } })
  }
  return ok(await getStatus(ctx.params.statusId!, ctx.auth.userId))
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await deleteStatus(ctx.params.statusId!, ctx.auth.userId))
})
