import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { z } from 'zod'
import { createCallLink, listCallLinks } from '@/lib/services/calls'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listCallLinks(ctx.auth.userId))
})

export const POST = withApi(
  {
    auth: 'required',
    body: z.object({
      title: z.string().trim().max(80).optional(),
      joinPolicy: z.enum(['open', 'approval']).default('approval'),
      expiresInHours: z.coerce.number().int().min(1).max(720).optional(),
      maxParticipants: z.coerce.number().int().min(2).max(4).default(4),
    }),
  },
  async (ctx) => {
    return created(await createCallLink(ctx.auth.userId, ctx.body))
  },
)
