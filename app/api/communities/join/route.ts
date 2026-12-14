import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { joinCommunity } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: z.object({ communityId: z.string().uuid() }) }, async (ctx) => {
  return ok(await joinCommunity(ctx.body.communityId, ctx.auth.userId))
})
