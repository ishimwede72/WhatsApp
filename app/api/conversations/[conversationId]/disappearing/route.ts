import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getConversationForUser } from '@/lib/services/conversations'
import { query, one } from '@/lib/db'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const id = ctx.params.conversationId!
  await getConversationForUser(id, ctx.auth.userId)
  const row = await one<{ disappearing_seconds: number | null }>(
    `select disappearing_seconds from conversations where id = $1`,
    [id],
  )
  return ok({ seconds: row?.disappearing_seconds ?? null })
})

export const PATCH = withApi(
  { auth: 'required', body: z.object({ seconds: z.number().int().min(0).max(604800).nullable() }) },
  async (ctx) => {
    const id = ctx.params.conversationId!
    await getConversationForUser(id, ctx.auth.userId)
    await query(`update conversations set disappearing_seconds = $2 where id = $1`, [id, ctx.body.seconds || null])
    return ok({ seconds: ctx.body.seconds || null })
  },
)
