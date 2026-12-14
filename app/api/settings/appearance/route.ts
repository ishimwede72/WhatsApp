import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { settingsAppearanceSchema } from '@/lib/validation/schemas'
import { getPreferences, updatePreferences } from '@/lib/services/settings'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getPreferences(ctx.auth.userId))
})

export const PATCH = withApi({ auth: 'required', body: settingsAppearanceSchema }, async (ctx) => {
  return ok(await updatePreferences(ctx.auth.userId, ctx.body))
})
