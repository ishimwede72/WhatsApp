import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { settingsPrivacySchema } from '@/lib/validation/schemas'
import { getPrivacySettings, updatePrivacySettings } from '@/lib/services/settings'
import { query } from '@/lib/db'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getPrivacySettings(ctx.auth.userId))
})

export const PATCH = withApi({ auth: 'required', body: settingsPrivacySchema }, async (ctx) => {
  const settings = await updatePrivacySettings(ctx.auth.userId, ctx.body)
  await query(`insert into audit_logs (user_id, action, metadata) values ($1,'settings.privacy_changed',$2)`, [
    ctx.auth.userId,
    JSON.stringify(ctx.body),
  ])
  return ok(settings)
})
