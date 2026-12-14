import { withApi } from '@/lib/api/handler'
import { created } from '@/lib/api/response'
import { z } from 'zod'
import { getConversationForUser } from '@/lib/services/conversations'
import { one } from '@/lib/db'

export const runtime = 'nodejs'

export const POST = withApi(
  { auth: 'required', body: z.object({ reason: z.string().trim().min(3).max(200), details: z.string().trim().max(2000).optional() }) },
  async (ctx) => {
    const id = ctx.params.conversationId!
    await getConversationForUser(id, ctx.auth.userId)
    const row = await one<{ id: string }>(
      `insert into reports (reporter_id, target_type, target_id, reason, details) values ($1,'conversation',$2,$3,$4) returning id`,
      [ctx.auth.userId, id, ctx.body.reason, ctx.body.details ?? null],
    )
    return created({ reportId: row!.id })
  },
)
