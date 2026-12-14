import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { listDevices } from '@/lib/services/auth'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const devices = await listDevices(ctx.auth.userId)
  return ok(devices, { meta: { current: ctx.auth.deviceId } })
})
