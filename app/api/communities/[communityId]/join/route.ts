import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { joinCommunity } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await joinCommunity(ctx.params.communityId!, ctx.auth.userId))
})
