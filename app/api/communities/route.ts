import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { communityCreateSchema } from '@/lib/validation/schemas'
import { createCommunity, discoverCommunities, listCommunities } from '@/lib/services/communities'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const mine = await listCommunities(ctx.auth.userId)
  const discover = ctx.query.get('discover') === 'true'
  const items = discover ? await discoverCommunities(ctx.auth.userId, ctx.query.get('q') ?? undefined) : mine
  return ok(items, { meta: { count: items.length, mine: mine.length } })
})

export const POST = withApi({ auth: 'required', body: communityCreateSchema }, async (ctx) => {
  return created(await createCommunity(ctx.auth.userId, ctx.body))
})
