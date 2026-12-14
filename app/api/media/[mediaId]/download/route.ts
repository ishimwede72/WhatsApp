import { withApi } from '@/lib/api/handler'
import { getMediaForUser } from '@/lib/services/media'
import { storage } from '@/lib/storage'

export const runtime = 'nodejs'

/** Streams the file with Content-Disposition attachment. Authorization is enforced first. */
export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const media = await getMediaForUser(ctx.params.mediaId!, ctx.auth.userId, 'download')
  const stream = await storage.getStream(media.storageKey)
  return new Response(stream as unknown as ReadableStream, {
    headers: {
      'content-type': media.mimeType,
      'content-length': String(media.size),
      'content-disposition': `attachment; filename="${encodeURIComponent(media.name)}"`,
      'cache-control': 'private, max-age=60',
    },
  })
})
