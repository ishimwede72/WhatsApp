import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { aiStatus, sendPrompt } from '@/lib/services/ai'

export const runtime = 'nodejs'
export const maxDuration = 60

export const POST = withApi(
  { auth: 'required', body: z.object({ conversationId: z.string().uuid().optional(), message: z.string().trim().min(1).max(4000) }), limit: { limit: 20, windowMs: 3600_000 } },
  async (ctx) => {
    const result = await sendPrompt(ctx.auth.userId, ctx.body)
    return ok(result, { meta: { provider: aiStatus() } })
  },
)
