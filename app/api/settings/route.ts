import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getPreferences, getPrivacySettings, getNotificationPreferences } from '@/lib/services/settings'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const [appearance, privacy, notifications] = await Promise.all([
    getPreferences(ctx.auth.userId),
    getPrivacySettings(ctx.auth.userId),
    getNotificationPreferences(ctx.auth.userId),
  ])
  return ok({ appearance, privacy, notifications })
})
