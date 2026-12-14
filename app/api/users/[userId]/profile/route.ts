import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { notFound } from '@/lib/api/errors'
import { getPublicProfile } from '@/lib/services/users'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const profile = await getPublicProfile(ctx.auth.userId, ctx.params.userId!)
  if (!profile) throw notFound('User not found')
  return ok(profile)
})
