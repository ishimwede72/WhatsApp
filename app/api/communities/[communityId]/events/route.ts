import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { eventSchema } from '@/lib/validation/schemas'
import { createEvent, listEvents } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listEvents(ctx.params.communityId!, ctx.auth.userId))
})

export const POST = withApi({ auth: 'required', body: eventSchema }, async (ctx) => {
  return created(await createEvent(ctx.params.communityId!, ctx.auth.userId, ctx.body))
})
