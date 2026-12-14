import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { cancelScheduled } from '@/lib/services/message-actions'

export const runtime = 'nodejs'

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await cancelScheduled(ctx.auth.userId, ctx.params.scheduledId!))
})
