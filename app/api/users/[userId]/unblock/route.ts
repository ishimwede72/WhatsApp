import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { unblockUser } from '@/lib/services/users'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required' }, async (ctx) => {
  await unblockUser(ctx.auth.userId, ctx.params.userId!)
  return ok({ blocked: false })
})
