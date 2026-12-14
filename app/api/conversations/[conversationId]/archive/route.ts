import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { setArchived } from '@/lib/services/conversations'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required' }, async (ctx) => {
  await setArchived(ctx.params.conversationId!, ctx.auth.userId, true)
  return ok({ archived: true })
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  await setArchived(ctx.params.conversationId!, ctx.auth.userId, false)
  return ok({ archived: false })
})
