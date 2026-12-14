import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { reactSchema } from '@/lib/validation/schemas'
import { reactToUpdate } from '@/lib/services/channels'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: reactSchema }, async (ctx) => {
  return ok(await reactToUpdate(ctx.params.updateId!, ctx.auth.userId, ctx.body.emoji))
})
