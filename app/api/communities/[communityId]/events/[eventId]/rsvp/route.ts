import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { rsvpEvent } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const POST = withApi(
  { auth: 'required', body: z.object({ response: z.enum(['going', 'maybe', 'declined']) }) },
  async (ctx) => ok(await rsvpEvent(ctx.params.eventId!, ctx.auth.userId, ctx.body.response)),
)
