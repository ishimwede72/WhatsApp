import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { followChannel } from '@/lib/services/channels'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await followChannel(ctx.params.channelId!, ctx.auth.userId, true))
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await followChannel(ctx.params.channelId!, ctx.auth.userId, false))
})
