import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { pinMessage } from '@/lib/services/message-actions'
import { assertMessageAccess } from '@/lib/services/message-actions'

export const runtime = 'nodejs'

const bodySchema = z.object({ pinned: z.boolean().default(true) })

export const POST = withApi({ auth: 'required', body: bodySchema }, async (ctx) => {
  const message = await assertMessageAccess(ctx.params.messageId!, ctx.auth.userId)
  return ok(await pinMessage(message.conversation_id, ctx.params.messageId!, ctx.auth.userId, ctx.body.pinned))
})
