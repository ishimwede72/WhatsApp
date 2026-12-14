import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { reactSchema } from '@/lib/validation/schemas'
import { listStatusReplies, reactToStatus } from '@/lib/services/status'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: reactSchema }, async (ctx) => {
  return ok(await reactToStatus(ctx.params.statusId!, ctx.auth.userId, ctx.body.emoji))
})

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listStatusReplies(ctx.params.statusId!, ctx.auth.userId))
})
