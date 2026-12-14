import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { pollVoteSchema } from '@/lib/validation/schemas'
import { voteCommunityPoll } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: pollVoteSchema }, async (ctx) => {
  return ok(await voteCommunityPoll(ctx.params.pollId!, ctx.auth.userId, ctx.body.optionIndex))
})
