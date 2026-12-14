import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { signSocketTicket } from '@/lib/auth/tokens'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', sameOrigin: false, limit: { limit: 120, windowMs: 60_000 } }, async (ctx) => {
  const exp = Date.now() + 60_000
  const ticket = signSocketTicket({
    userId: ctx.auth.userId,
    sessionId: ctx.auth.sessionId,
    deviceId: ctx.auth.deviceId,
    exp,
  })
  return ok({ ticket, expiresAt: exp })
})
