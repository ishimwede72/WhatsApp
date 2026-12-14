import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { recoverSchema } from '@/lib/validation/schemas'
import { requestPasswordReset, resetPassword } from '@/lib/services/auth'
import { badRequest } from '@/lib/api/errors'

export const runtime = 'nodejs'

/** POST { identifier } requests a code; POST { identifier, code, password } consumes it. */
export const POST = withApi(
  { auth: 'optional', body: recoverSchema, limit: { limit: 6, windowMs: 15 * 60_000 } },
  async (ctx) => {
    if (!ctx.body.code || !ctx.body.password) {
      const result = await requestPasswordReset(ctx.body.identifier)
      return ok({ accepted: true, devCode: result.devCode }, { status: 202 })
    }
    if (!ctx.body.code || !ctx.body.password) throw badRequest('Code and new password are required')
    const result = await resetPassword({
      identifier: ctx.body.identifier,
      code: ctx.body.code,
      password: ctx.body.password,
    })
    return ok(result)
  },
)
