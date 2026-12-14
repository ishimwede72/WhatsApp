import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getCommunity, linkGroup, unlinkGroup } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const community = await getCommunity(ctx.params.communityId!, ctx.auth.userId)
  return ok(community.groups)
})

export const POST = withApi({ auth: 'required', body: z.object({ groupId: z.string().uuid() }) }, async (ctx) => {
  return ok(await linkGroup(ctx.params.communityId!, ctx.auth.userId, ctx.body.groupId))
})

export const DELETE = withApi({ auth: 'required', body: z.object({ groupId: z.string().uuid() }) }, async (ctx) => {
  return ok(await unlinkGroup(ctx.params.communityId!, ctx.auth.userId, ctx.body.groupId))
})
