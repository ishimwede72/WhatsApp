import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { addParticipant, getParticipants, removeParticipant } from '@/lib/services/conversations'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getParticipants(ctx.params.conversationId!))
})

export const POST = withApi({ auth: 'required', body: z.object({ userId: z.string().uuid() }) }, async (ctx) => {
  await addParticipant(ctx.params.conversationId!, ctx.auth.userId, ctx.body.userId)
  return ok(await getParticipants(ctx.params.conversationId!))
})

export const DELETE = withApi({ auth: 'required', body: z.object({ userId: z.string().uuid() }) }, async (ctx) => {
  await removeParticipant(ctx.params.conversationId!, ctx.auth.userId, ctx.body.userId)
  return ok({ removed: true })
})
