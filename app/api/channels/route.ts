import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { channelCreateSchema } from '@/lib/validation/schemas'
import { createChannel, discoverChannels } from '@/lib/services/channels'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const channels = await discoverChannels(ctx.auth.userId, {
    q: ctx.query.get('q') ?? undefined,
    category: ctx.query.get('category') ?? undefined,
  })
  return ok(channels, { meta: { count: channels.length } })
})

export const POST = withApi({ auth: 'required', body: channelCreateSchema, limit: { limit: 10, windowMs: 3600_000 } }, async (ctx) => {
  return created(await createChannel(ctx.auth.userId, ctx.body))
})
