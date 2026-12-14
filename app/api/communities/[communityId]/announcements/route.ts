import { withApi } from '@/lib/api/handler'
import { created } from '@/lib/api/response'
import { z } from 'zod'
import { getCommunity, postAnnouncement } from '@/lib/services/communities'
import { ok } from '@/lib/api/response'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const community = await getCommunity(ctx.params.communityId!, ctx.auth.userId)
  return ok(community.announcements)
})

export const POST = withApi({ auth: 'required', body: z.object({ content: z.string().trim().min(1).max(2000) }) }, async (ctx) => {
  return created(await postAnnouncement(ctx.params.communityId!, ctx.auth.userId, ctx.body.content))
})
