import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { notFound } from '@/lib/api/errors'
import { getMessage } from '@/lib/services/messages'
import { assertMember } from '@/lib/services/conversations'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const message = await getMessage(ctx.auth.userId, ctx.params.messageId!)
  if (!message) throw notFound('Message not found')
  await assertMember(message.conversationId, ctx.auth.userId)
  return ok(message)
})
