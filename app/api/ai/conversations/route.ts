import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { aiStatus, listConversations } from '@/lib/services/ai'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listConversations(ctx.auth.userId), { meta: { provider: aiStatus() } })
})
