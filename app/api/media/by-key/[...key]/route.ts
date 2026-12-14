import { NextResponse } from 'next/server'
import { storage } from '@/lib/storage'
import { getSession } from '@/lib/auth/session'
import { one } from '@/lib/db'
import { verifySignedKey } from '@/lib/storage'

export const runtime = 'nodejs'

/**
 * Serves a stored object by key. Access requires either a signed URL (exp+sig, used for
 * avatars in <img> tags) or an authenticated session whose media permission check passes.
 */
export async function GET(req: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key } = await context.params
  const storageKey = key.map(decodeURIComponent).join('/')
  const url = new URL(req.url)
  const exp = url.searchParams.get('exp')
  const sig = url.searchParams.get('sig')

  let allowed = verifySignedKey(storageKey, exp, sig)
  if (!allowed) {
    const session = await getSession()
    if (session) {
      const media = await one<{ id: string }>(`select id from media_files where storage_key = $1 and deleted_at is null`, [storageKey])
      if (media) {
        const { getMediaForUser } = await import('@/lib/services/media')
        try {
          await getMediaForUser(media.id, session.userId, 'view')
          allowed = true
        } catch {
          allowed = false
        }
      }
    }
  }
  if (!allowed) return new NextResponse('Forbidden', { status: 403 })

  const record = await one<{ mime_type: string; original_name: string }>(
    `select mime_type, original_name from media_files where storage_key = $1`,
    [storageKey],
  )
  if (!record) return new NextResponse('Not found', { status: 404 })
  try {
    const stream = await storage.getStream(storageKey)
    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'content-type': record.mime_type,
        'cache-control': 'private, max-age=86400',
        'content-disposition': `inline; filename="${encodeURIComponent(record.original_name)}"`,
      },
    })
  } catch {
    return new NextResponse('Not found', { status: 404 })
  }
}
