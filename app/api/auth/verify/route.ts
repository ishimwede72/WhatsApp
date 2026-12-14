import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { verifySchema } from '@/lib/validation/schemas'
import { verifyCode } from '@/lib/services/auth'

export const runtime = 'nodejs'

export const POST = withApi(
  { auth: 'required', body: verifySchema, limit: { limit: 20, windowMs: 10 * 60_000 } },
  async (ctx) => {
    const result = await verifyCode({ userId: ctx.auth.userId, purpose: ctx.body.purpose, code: ctx.body.code })
    return ok(result)
  },
)
