import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { softDeleteMedia } from '@/lib/services/media'

export const runtime = 'nodejs'

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  const result = await softDeleteMedia(ctx.params.mediaId!, ctx.auth.userId)
  return ok(result)
})
