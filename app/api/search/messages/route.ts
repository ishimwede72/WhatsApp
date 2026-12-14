import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { searchMessages } from '@/lib/services/messages'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required', limit: { limit: 60, windowMs: 60_000 } }, async (ctx) => {
  const q = (ctx.query.get('q') ?? '').trim()
  if (!q) return ok([])
  const results = await searchMessages({
    userId: ctx.auth.userId,
    q,
    conversationId: ctx.query.get('conversationId') ?? undefined,
    senderId: ctx.query.get('senderId') ?? undefined,
    from: ctx.query.get('from') ?? undefined,
    to: ctx.query.get('to') ?? undefined,
    limit: 30,
  })
  return ok(results, { meta: { count: results.length, q } })
})
