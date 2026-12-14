import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { z } from 'zod'
import { listInvitations, rotateInviteCode } from '@/lib/services/groups'
import { one } from '@/lib/db'
import { getGroupForUser } from '@/lib/services/groups'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const groupId = ctx.params.groupId
  if (!groupId) return ok(await listInvitations(ctx.auth.userId))
  const group = await getGroupForUser(groupId, ctx.auth.userId)
  const rows = await one<{ invite_code: string | null }>(`select invite_code from groups where id = $1`, [groupId])
  return ok({ inviteCode: rows?.invite_code ?? null, group })
})

export const POST = withApi({ auth: 'required', body: z.object({ rotate: z.boolean().optional() }) }, async (ctx) => {
  if (ctx.body.rotate) return created(await rotateInviteCode(ctx.params.groupId!, ctx.auth.userId))
  return created(await rotateInviteCode(ctx.params.groupId!, ctx.auth.userId))
})
