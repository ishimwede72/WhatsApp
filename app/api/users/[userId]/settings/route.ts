import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { forbidden } from '@/lib/api/errors'
import { settingsAppearanceSchema } from '@/lib/validation/schemas'
import { getPreferences, updatePreferences } from '@/lib/services/settings'

export const runtime = 'nodejs'

function assertSelf(ctx: { auth: { userId: string }; params: Record<string, string> }) {
  if (ctx.params.userId !== ctx.auth.userId) throw forbidden('You can only read your own settings')
}

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  assertSelf(ctx)
  return ok(await getPreferences(ctx.auth.userId))
})

export const PATCH = withApi({ auth: 'required', body: settingsAppearanceSchema }, async (ctx) => {
  assertSelf(ctx)
  return ok(await updatePreferences(ctx.auth.userId, ctx.body))
})
