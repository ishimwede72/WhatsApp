import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getCall } from '@/lib/services/calls'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const call = await getCall(ctx.params.callId!, ctx.auth.userId)
  return ok(call.participants)
})
