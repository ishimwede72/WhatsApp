import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getGroupForUser, leaveGroup, updateGroup } from '@/lib/services/groups'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getGroupForUser(ctx.params.groupId!, ctx.auth.userId))
})

export const PATCH = withApi(
  { auth: 'required', body: z.object({ name: z.string().trim().min(1).max(80).optional(), description: z.string().trim().max(500).optional() }) },
  async (ctx) => {
    return ok(await updateGroup(ctx.params.groupId!, ctx.auth.userId, ctx.body))
  },
)

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await leaveGroup(ctx.params.groupId!, ctx.auth.userId))
})
