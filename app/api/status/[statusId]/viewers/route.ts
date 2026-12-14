import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { listViewers } from '@/lib/services/status'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listViewers(ctx.params.statusId!, ctx.auth.userId))
})
