import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { setMuted } from '@/lib/services/conversations'
import { muteSchema } from '@/lib/validation/schemas'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: muteSchema }, async (ctx) => {
  const until = await setMuted(ctx.params.conversationId!, ctx.auth.userId, ctx.body.hours)
  return ok({ mutedUntil: until?.toISOString() ?? null })
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  await setMuted(ctx.params.conversationId!, ctx.auth.userId, 0)
  return ok({ mutedUntil: null })
})
