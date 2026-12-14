import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { groupCreateSchema } from '@/lib/validation/schemas'
import { listGroups } from '@/lib/services/groups'
import { createGroupConversation } from '@/lib/services/conversations'
import { emitToUsers } from '@/lib/realtime/server'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const groups = await listGroups(ctx.auth.userId)
  return ok(groups, { meta: { count: groups.length } })
})

export const POST = withApi({ auth: 'required', body: groupCreateSchema, limit: { limit: 20, windowMs: 3600_000 } }, async (ctx) => {
  const result = await createGroupConversation(ctx.auth.userId, {
    title: ctx.body.name,
    description: ctx.body.description,
    participantIds: ctx.body.participantIds,
  })
  await emitToUsers([ctx.auth.userId, ...ctx.body.participantIds], 'group:created', result)
  return created(result)
})
