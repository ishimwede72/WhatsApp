import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getSecurityOverview } from '@/lib/services/settings'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getSecurityOverview(ctx.auth.userId))
})
