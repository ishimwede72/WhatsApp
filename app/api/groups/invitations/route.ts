import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { listInvitations, respondToInvitation } from '@/lib/services/groups'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listInvitations(ctx.auth.userId))
})

export const POST = withApi(
  { auth: 'required', body: z.object({ invitationId: z.string().uuid(), accept: z.boolean() }) },
  async (ctx) => {
    return ok(await respondToInvitation(ctx.body.invitationId, ctx.auth.userId, ctx.body.accept))
  },
)
