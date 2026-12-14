import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { updateProfileSchema } from '@/lib/validation/schemas'
import { getPublicProfile, updateOwnProfile } from '@/lib/services/users'
import { forbidden, notFound } from '@/lib/api/errors'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const profile = await getPublicProfile(ctx.auth.userId, ctx.params.userId!)
  if (!profile) throw notFound('User not found')
  return ok(profile)
})

export const PATCH = withApi({ auth: 'required', body: updateProfileSchema }, async (ctx) => {
  if (ctx.params.userId !== ctx.auth.userId) throw forbidden('You can only edit your own profile')
  const { name, about, avatarMediaId } = ctx.body
  if (about !== undefined && about.length > 139) throw forbidden('About text is too long')
  await updateOwnProfile(ctx.auth.userId, { name, about, avatarMediaId })
  const profile = await getPublicProfile(ctx.auth.userId, ctx.auth.userId)
  return ok({ ...profile, name: name ?? profile?.name })
})
