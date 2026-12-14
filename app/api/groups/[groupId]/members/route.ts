import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getGroupForUser, setMemberRole } from '@/lib/services/groups'
import { addParticipant, removeParticipant } from '@/lib/services/conversations'
import { unprocessable } from '@/lib/api/errors'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const group = await getGroupForUser(ctx.params.groupId!, ctx.auth.userId)
  return ok(group.members)
})

export const POST = withApi({ auth: 'required', body: z.object({ userIds: z.array(z.string().uuid()).min(1).max(50) }) }, async (ctx) => {
  const group = await getGroupForUser(ctx.params.groupId!, ctx.auth.userId)
  for (const userId of ctx.body.userIds) {
    await addParticipant(group.conversationId, ctx.auth.userId, userId)
  }
  return ok({ added: ctx.body.userIds.length })
})

export const PATCH = withApi(
  { auth: 'required', body: z.object({ userId: z.string().uuid(), role: z.enum(['admin', 'member']) }) },
  async (ctx) => {
    return ok(await setMemberRole(ctx.params.groupId!, ctx.auth.userId, ctx.body.userId, ctx.body.role))
  },
)

export const DELETE = withApi(
  { auth: 'required', body: z.object({ userId: z.string().uuid().optional() }).partial().optional() },
  async (ctx) => {
    const group = await getGroupForUser(ctx.params.groupId!, ctx.auth.userId)
    const userId = ctx.body?.userId ?? ctx.query.get('userId')
    if (!userId) throw unprocessable('Choose the member to remove')
    await removeParticipant(group.conversationId, ctx.auth.userId, userId)
    return ok({ removed: true })
  },
)
