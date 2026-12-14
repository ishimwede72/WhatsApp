import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { setChannelMuted } from '@/lib/services/channels'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: z.object({ muted: z.boolean() }) }, async (ctx) => {
  return ok(await setChannelMuted(ctx.params.channelId!, ctx.auth.userId, ctx.body.muted))
})
