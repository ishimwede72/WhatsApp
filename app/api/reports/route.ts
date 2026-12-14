import { withApi } from '@/lib/api/handler'
import { created, ok } from '@/lib/api/response'
import { reportSchema } from '@/lib/validation/schemas'
import { one, many } from '@/lib/db'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const rows = await many<{ id: string; target_type: string; target_id: string; reason: string; status: string; created_at: Date }>(
    `select id, target_type, target_id, reason, status, created_at from reports where reporter_id = $1 order by created_at desc`,
    [ctx.auth.userId],
  )
  return ok(rows.map((r) => ({ ...r, created_at: r.created_at.toISOString() })))
})

export const POST = withApi({ auth: 'required', body: reportSchema }, async (ctx) => {
  const row = await one<{ id: string }>(
    `insert into reports (reporter_id, target_type, target_id, reason, details) values ($1,$2,$3,$4,$5) returning id`,
    [ctx.auth.userId, ctx.body.targetType, ctx.body.targetId, ctx.body.reason, ctx.body.details ?? null],
  )
  return created({ id: row!.id })
})
