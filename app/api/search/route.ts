import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { searchAll } from '@/lib/services/search'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required', limit: { limit: 60, windowMs: 60_000 } }, async (ctx) => {
  const q = (ctx.query.get('q') ?? '').trim()
  if (!q) return ok({ messages: [], contacts: [], groups: [], channels: [], communities: [], media: [] })
  return ok(await searchAll(ctx.auth.userId, q), { meta: { q } })
})
