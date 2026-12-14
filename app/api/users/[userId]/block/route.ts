import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { blockUser } from '@/lib/services/users'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: z.object({ reason: z.string().max(200).optional() }).partial() }, async (ctx) => {
  await blockUser(ctx.auth.userId, ctx.params.userId!, ctx.body?.reason ?? null)
  return ok({ blocked: true })
})
