import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { pollVoteSchema } from '@/lib/validation/schemas'
import { votePoll } from '@/lib/services/channels'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: pollVoteSchema }, async (ctx) => {
  return ok(await votePoll(ctx.params.updateId!, ctx.auth.userId, ctx.body.optionIndex))
})
