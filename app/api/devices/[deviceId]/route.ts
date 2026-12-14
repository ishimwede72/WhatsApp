import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { notFound } from '@/lib/api/errors'
import { listDevices, revokeDevice } from '@/lib/services/auth'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const devices = await listDevices(ctx.auth.userId)
  const device = devices.find((d) => d.id === ctx.params.deviceId)
  if (!device) throw notFound('Device not found')
  return ok({ ...device, current: device.id === ctx.auth.deviceId })
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  await revokeDevice(ctx.auth.userId, ctx.params.deviceId!)
  return ok({ revoked: true })
})
