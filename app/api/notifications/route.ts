import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { listNotifications } from '@/lib/services/settings'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const result = await listNotifications(ctx.auth.userId, 50)
  return ok(result.items, { meta: { unread: result.unread, count: result.items.length } })
})
