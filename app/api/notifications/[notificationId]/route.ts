import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { one } from '@/lib/db'
import { notFound } from '@/lib/api/errors'
import { z } from 'zod'

export const runtime = 'nodejs'

export const PATCH = withApi(
  { auth: 'required', body: z.object({ read: z.boolean().default(true) }) },
  async (ctx) => {
    const row = await one<{ id: string; read_at: Date | null }>(
      `update notifications set read_at = case when $3 then coalesce(read_at, now()) else null end
       where id = $1 and user_id = $2 returning id, read_at`,
      [ctx.params.notificationId!, ctx.auth.userId, ctx.body.read],
    )
    if (!row) throw notFound('Notification not found')
    return ok({ read: Boolean(row.read_at) })
  },
)

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  const row = await one<{ id: string }>(
    `delete from notifications where id = $1 and user_id = $2 returning id`,
    [ctx.params.notificationId!, ctx.auth.userId],
  )
  if (!row) throw notFound('Notification not found')
  return ok({ dismissed: true })
})
