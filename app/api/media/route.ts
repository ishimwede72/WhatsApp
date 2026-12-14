import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { listUserMediaLibrary } from '@/lib/services/search'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listUserMediaLibrary(ctx.auth.userId))
})
