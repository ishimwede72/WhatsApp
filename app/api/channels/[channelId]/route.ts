import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { channelUpdateSchema } from '@/lib/validation/schemas'
import { getChannel, updateChannel } from '@/lib/services/channels'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getChannel(ctx.params.channelId!, ctx.auth.userId))
})

export const PATCH = withApi({ auth: 'required', body: channelUpdateSchema }, async (ctx) => {
  return ok(await updateChannel(ctx.params.channelId!, ctx.auth.userId, ctx.body))
})
