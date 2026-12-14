import { withApi } from '@/lib/api/handler'
import { created } from '@/lib/api/response'
import { badRequest } from '@/lib/api/errors'
import { saveUpload } from '@/lib/services/media'
import { env } from '@/lib/env'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', limit: { limit: 30, windowMs: 60 * 60_000 } }, async (ctx) => {
  const form = await ctx.req.formData()
  const file = form.get('file')
  if (!(file instanceof File)) throw badRequest('No file provided', { file: 'Choose a file' })
  if (file.size > env.UPLOAD_MAX_BYTES) throw badRequest(`Files must be under ${env.UPLOAD_MAX_BYTES / 1024 / 1024} MB`)
  const buffer = Buffer.from(await file.arrayBuffer())
  const result = await saveUpload({
    ownerId: ctx.auth.userId,
    fileName: file.name || 'upload',
    declaredMime: file.type || 'application/octet-stream',
    buffer,
    voice: form.get('voice') === 'true',
  })
  return created({ ...result, name: file.name, mimeType: result.mimeType, size: result.size })
})
