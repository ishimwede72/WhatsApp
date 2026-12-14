import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getCall, transitionCall } from '@/lib/services/calls'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getCall(ctx.params.callId!, ctx.auth.userId))
})

export const PATCH = withApi(
  {
    auth: 'required',
    body: z.object({
      action: z.enum(['accept', 'reject', 'end', 'mute', 'unmute', 'video-on', 'video-off']),
    }),
  },
  async (ctx) => {
    return ok(await transitionCall(ctx.params.callId!, ctx.auth.userId, ctx.body.action))
  },
)
