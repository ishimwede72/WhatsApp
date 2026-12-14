import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { z } from 'zod'
import { approveLink, createLinkRequest, getLinkStatus } from '@/lib/services/devices'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'optional' }, async (ctx) => {
  const code = ctx.query.get('code')
  if (!code) return ok({ status: 'unknown' })
  return ok(await getLinkStatus(code))
})

export const POST = withApi({ auth: 'optional', body: z.object({}).partial().optional(), limit: { limit: 10, windowMs: 600_000 } }, async () => {
  return created(await createLinkRequest())
})

export const PATCH = withApi(
  { auth: 'required', body: z.object({ code: z.string().trim().length(8) }) },
  async (ctx) => {
    return ok(await approveLink(ctx.auth.userId, ctx.auth.deviceId, ctx.body.code))
  },
)
