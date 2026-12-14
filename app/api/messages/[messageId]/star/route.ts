import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { starMessage } from '@/lib/services/message-actions'
import { z } from 'zod'

export const runtime = 'nodejs'

const bodySchema = z.object({ starred: z.boolean().default(true) })

export const POST = withApi({ auth: 'required', body: bodySchema }, async (ctx) => {
  return ok(await starMessage(ctx.params.messageId!, ctx.auth.userId, ctx.body.starred))
})
