import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { query } from '@/lib/db'
import { z } from 'zod'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: z.object({ ids: z.array(z.string().uuid()).optional() }).partial() }, async (ctx) => {
  const ids = ctx.body?.ids
  const res = ids?.length
    ? await query(`update notifications set read_at = now() where user_id = $1 and id = any($2::uuid[]) and read_at is null`, [ctx.auth.userId, ids])
    : await query(`update notifications set read_at = now() where user_id = $1 and read_at is null`, [ctx.auth.userId])
  return ok({ marked: res.rowCount ?? 0 })
})
