import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { channelPostSchema } from '@/lib/validation/schemas'
import { listUpdates, publishUpdate } from '@/lib/services/channels'
import { badRequest } from '@/lib/api/errors'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const updates = await listUpdates(ctx.params.channelId!, ctx.auth.userId)
  return ok(updates, { meta: { count: updates.length } })
})

export const POST = withApi({ auth: 'required', body: channelPostSchema }, async (ctx) => {
  if (ctx.body.type === 'poll' && !ctx.body.poll) throw badRequest('Polls need a question and options')
  if (ctx.body.type !== 'poll' && !ctx.body.content && !ctx.body.mediaId) throw badRequest('Add text or media')
  return created(await publishUpdate(ctx.params.channelId!, ctx.auth.userId, ctx.body))
})
