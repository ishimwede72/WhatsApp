import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { listOwnSessions, revokeOtherSessions } from '@/lib/services/auth'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listOwnSessions(ctx.auth.userId, ctx.auth.sessionId))
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  const revoked = await revokeOtherSessions(ctx.auth.userId, ctx.auth.sessionId)
  return ok({ revoked })
})
