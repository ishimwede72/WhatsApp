import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { z } from 'zod'
import { listScheduled } from '@/lib/services/messages'
import { one } from '@/lib/db'
import { assertMember } from '@/lib/services/conversations'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listScheduled(ctx.auth.userId))
})

export const POST = withApi(
  {
    auth: 'required',
    body: z.object({
      conversationId: z.string().uuid(),
      content: z.string().trim().min(1).max(4096),
      scheduledFor: z.string().datetime(),
    }),
  },
  async (ctx) => {
    await assertMember(ctx.body.conversationId, ctx.auth.userId)
    const row = await one<{ id: string }>(
      `insert into scheduled_messages (sender_id, conversation_id, content, scheduled_for) values ($1,$2,$3,$4) returning id`,
      [ctx.auth.userId, ctx.body.conversationId, ctx.body.content, ctx.body.scheduledFor],
    )
    return created({ id: row!.id, scheduledFor: ctx.body.scheduledFor })
  },
)
