import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getMediaForUser } from '@/lib/services/media'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const media = await getMediaForUser(ctx.params.mediaId!, ctx.auth.userId)
  return ok(media)
})
