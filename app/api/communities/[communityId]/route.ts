import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getCommunity, updateCommunity } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getCommunity(ctx.params.communityId!, ctx.auth.userId))
})

export const PATCH = withApi(
  { auth: 'required', body: z.object({ name: z.string().trim().min(2).max(80).optional(), description: z.string().trim().max(1000).optional() }) },
  async (ctx) => {
    return ok(await updateCommunity(ctx.params.communityId!, ctx.auth.userId, ctx.body))
  },
)
