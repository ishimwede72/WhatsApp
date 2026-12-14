import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { createConversationSchema } from '@/lib/validation/schemas'
import { createDirectConversation, createGroupConversation, listConversations } from '@/lib/services/conversations'
import { emitToUsers } from '@/lib/realtime/server'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const filter = (ctx.query.get('filter') ?? 'all') as 'all' | 'unread' | 'groups' | 'favorites' | 'archived'
  const allowed = ['all', 'unread', 'groups', 'favorites', 'archived']
  const conversations = await listConversations(ctx.auth.userId, allowed.includes(filter) ? filter : 'all')
  return ok(conversations, { meta: { count: conversations.length, filter } })
})

export const POST = withApi(
  { auth: 'required', body: createConversationSchema, limit: { limit: 60, windowMs: 60_000 } },
  async (ctx) => {
    if (ctx.body.type === 'direct') {
      const otherId = ctx.body.participantIds[0]!
      const id = await createDirectConversation(ctx.auth.userId, otherId)
      await emitToUsers([ctx.auth.userId, otherId], 'conversation:created', { conversationId: id })
      return ok({ conversationId: id }, { status: 200 })
    }
    const { conversationId, groupId } = await createGroupConversation(ctx.auth.userId, {
      title: ctx.body.title ?? 'New group',
      description: ctx.body.description,
      participantIds: ctx.body.participantIds,
    })
    await emitToUsers(
      [ctx.auth.userId, ...ctx.body.participantIds],
      'group:created',
      { groupId, conversationId },
    )
    return created({ conversationId, groupId })
  },
)
