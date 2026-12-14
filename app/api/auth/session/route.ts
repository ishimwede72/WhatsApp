import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getPublicProfile } from '@/lib/services/users'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const profile = await getPublicProfile(ctx.auth.userId, ctx.auth.userId)
  return ok({
    user: {
      ...ctx.auth.user,
      ...profile,
      avatarUrl: profile?.avatarUrl ?? null,
      presence: profile?.presence ?? 'offline',
      lastSeenAt: profile?.lastSeenAt ?? null,
    },
    sessionId: ctx.auth.sessionId,
  })
})
