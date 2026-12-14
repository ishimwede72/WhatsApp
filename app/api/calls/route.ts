import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { callStartSchema } from '@/lib/validation/schemas'
import { callHistory, startCall } from '@/lib/services/calls'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const filterParam = ctx.query.get('filter') ?? 'all'
  const allowed = ['all', 'missed', 'incoming', 'outgoing'] as const
  const filter = allowed.includes(filterParam as never) ? (filterParam as typeof allowed[number]) : 'all'
  const calls = await callHistory(ctx.auth.userId, filter)
  return ok(calls, { meta: { count: calls.length, filter } })
})

export const POST = withApi({ auth: 'required', body: callStartSchema, limit: { limit: 20, windowMs: 3600_000 } }, async (ctx) => {
  return created(await startCall(ctx.auth.userId, ctx.body))
})
