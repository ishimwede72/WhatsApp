import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { inviteToCommunity, listMembers, removeMember, setMemberRole } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listMembers(ctx.params.communityId!, ctx.auth.userId))
})

export const POST = withApi({ auth: 'required', body: z.object({ userIds: z.array(z.string().uuid()).min(1).max(50) }) }, async (ctx) => {
  return ok(await inviteToCommunity(ctx.params.communityId!, ctx.auth.userId, ctx.body.userIds))
})

export const PATCH = withApi(
  { auth: 'required', body: z.object({ userId: z.string().uuid(), role: z.enum(['admin', 'member']) }) },
  async (ctx) => {
    return ok(await setMemberRole(ctx.params.communityId!, ctx.auth.userId, ctx.body.userId, ctx.body.role))
  },
)

export const DELETE = withApi({ auth: 'required', body: z.object({ userId: z.string().uuid() }) }, async (ctx) => {
  return ok(await removeMember(ctx.params.communityId!, ctx.auth.userId, ctx.body.userId))
})
