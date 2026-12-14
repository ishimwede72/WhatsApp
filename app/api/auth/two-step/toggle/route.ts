import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { disableTwoStep, enableTwoStep } from '@/lib/services/auth'

export const runtime = 'nodejs'

/**
 * Two-step verification is protected by the PIN itself, so turning it on or off requires the PIN.
 * There is no "turn off without proving you know the PIN" path.
 */
export const POST = withApi(
  {
    auth: 'required',
    body: z.object({
      enabled: z.boolean(),
      pin: z.string().regex(/^\d{6}$/, 'Use a 6-digit PIN'),
      recoveryEmail: z.string().email().optional(),
    }),
  },
  async (ctx) => {
    if (ctx.body.enabled) await enableTwoStep(ctx.auth.userId, ctx.body.pin, ctx.body.recoveryEmail ?? null)
    else await disableTwoStep(ctx.auth.userId, ctx.body.pin)
    return ok({ enabled: ctx.body.enabled })
  },
)
