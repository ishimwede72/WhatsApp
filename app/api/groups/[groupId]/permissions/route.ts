import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getGroupForUser, setPermissions } from '@/lib/services/groups'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const group = await getGroupForUser(ctx.params.groupId!, ctx.auth.userId)
  return ok(group.permissions)
})

export const PUT = withApi({ auth: 'required', body: z.record(z.string(), z.string()) }, async (ctx) => {
  return ok(await setPermissions(ctx.params.groupId!, ctx.auth.userId, ctx.body))
})
