import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { pollCreateSchema } from '@/lib/validation/schemas'
import { createPoll, listPolls } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listPolls(ctx.params.communityId!, ctx.auth.userId))
})

export const POST = withApi({ auth: 'required', body: pollCreateSchema }, async (ctx) => {
  return created(await createPoll(ctx.params.communityId!, ctx.auth.userId, ctx.body.question, ctx.body.options))
})
