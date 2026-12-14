import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { settingsNotificationsSchema } from '@/lib/validation/schemas'
import { getNotificationPreferences, updateNotificationPreferences } from '@/lib/services/settings'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getNotificationPreferences(ctx.auth.userId))
})

export const PATCH = withApi({ auth: 'required', body: settingsNotificationsSchema }, async (ctx) => {
  return ok(await updateNotificationPreferences(ctx.auth.userId, ctx.body))
})
