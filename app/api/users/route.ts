import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { searchUsers } from '@/lib/services/users'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const q = (ctx.query.get('q') ?? '').trim()
  const users = q ? await searchUsers(ctx.auth.userId, q) : []
  return ok(users, { meta: { count: users.length, q } })
})
