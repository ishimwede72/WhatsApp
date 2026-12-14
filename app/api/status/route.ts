import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { statusCreateSchema } from '@/lib/validation/schemas'
import { createStatus, listStatusFeed } from '@/lib/services/status'
import { emitToUsers } from '@/lib/realtime/server'
import { many } from '@/lib/db'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const scopeParam = ctx.query.get('scope') ?? 'recent'
  const scope = (['recent', 'viewed', 'mine', 'archive'] as const).includes(scopeParam as never)
    ? (scopeParam as 'recent' | 'viewed' | 'mine' | 'archive')
    : 'recent'
  const items = await listStatusFeed(ctx.auth.userId, scope)
  return ok(items, { meta: { count: items.length, scope } })
})

export const POST = withApi({ auth: 'required', body: statusCreateSchema, limit: { limit: 30, windowMs: 3600_000 } }, async (ctx) => {
  const result = await createStatus(ctx.auth.userId, ctx.body)
  const contacts = await many<{ contact_user_id: string }>(
    `select contact_user_id from contacts where owner_id = $1`,
    [ctx.auth.userId],
  )
  if (result.id) {
    await emitToUsers(
      contacts.map((c) => c.contact_user_id),
      'status:created',
      { statusId: result.id, userId: ctx.auth.userId },
    )
  }
  return created(result)
})
