import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { issueVerificationCode } from '@/lib/services/auth'

export const runtime = 'nodejs'

export const POST = withApi(
  {
    auth: 'required',
    body: z.object({ channel: z.enum(['email', 'phone']), target: z.string().trim().min(3).max(200) }),
    limit: { limit: 5, windowMs: 15 * 60_000 },
  },
  async (ctx) => {
    const purpose = ctx.body.channel === 'email' ? 'verify_email' : 'verify_phone'
    const devCode = await issueVerificationCode(ctx.auth.userId, purpose, ctx.body.channel, ctx.body.target)
    return ok({ sent: true, devCode }, { status: 202 })
  },
)
