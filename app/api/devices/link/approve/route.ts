import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { deviceLinkSchema } from '@/lib/validation/schemas'
import { approveLink } from '@/lib/services/devices'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: deviceLinkSchema }, async (ctx) => {
  return ok(await approveLink(ctx.auth.userId, ctx.auth.deviceId, ctx.body.code))
})
