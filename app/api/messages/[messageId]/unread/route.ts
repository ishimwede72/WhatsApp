import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { markUnread } from '@/lib/services/message-actions'
import { assertMessageAccess } from '@/lib/services/message-actions'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required' }, async (ctx) => {
  const message = await assertMessageAccess(ctx.params.messageId!, ctx.auth.userId)
  return ok(await markUnread(message.conversation_id, ctx.params.messageId!, ctx.auth.userId))
})
