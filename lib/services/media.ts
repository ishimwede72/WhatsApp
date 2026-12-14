import { createHash } from 'node:crypto'
import { extname } from 'node:path'
import { many, one, query } from '@/lib/db'
import { badRequest, forbidden, notFound, ApiError } from '@/lib/api/errors'
import { MIME_KINDS, sniffMime, storage } from '@/lib/storage'
import { env } from '@/lib/env'
import { shortCode } from '@/lib/utils/ids'

const MAX_BYTES = env.UPLOAD_MAX_BYTES

export type MediaDTO = {
  id: string
  kind: 'image' | 'video' | 'audio' | 'voice' | 'document'
  name: string
  mimeType: string
  size: number
  url: string
  thumbnailUrl: string | null
  createdAt: string
  ownerId: string
}

export async function saveUpload(opts: {
  ownerId: string
  fileName: string
  declaredMime: string
  buffer: Buffer
  voice?: boolean
}) {
  if (!opts.buffer.length) throw badRequest('The file is empty')
  if (opts.buffer.length > MAX_BYTES) throw new ApiError('payload_too_large', `Files must be under ${MAX_BYTES / 1024 / 1024} MB`)
  const sniffed = sniffMime(opts.buffer, opts.declaredMime)
  const kindBase = MIME_KINDS[sniffed] ?? MIME_KINDS[opts.declaredMime]
  if (!kindBase) {
    throw badRequest('Unsupported file type', { file: `Files of type ${sniffed} are not allowed` })
  }
  const kind = opts.voice && kindBase === 'audio' ? 'voice' : kindBase
  const usage = await one<{ total: string }>(
    `select coalesce(sum(size_bytes),0) as total from media_files where owner_id = $1 and deleted_at is null`,
    [opts.ownerId],
  )
  const QUOTA = 2 * 1024 * 1024 * 1024 // 2 GB per user in this deployment
  if (Number(usage?.total ?? 0) + opts.buffer.length > QUOTA) {
    throw new ApiError('payload_too_large', 'Storage quota reached. Delete some media to free space.')
  }
  const ext = extname(opts.fileName).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 10)
  const key = `u/${opts.ownerId}/${shortCode(10)}${ext || ''}`
  await storage.put(key, opts.buffer, sniffed)
  const checksum = createHash('sha256').update(opts.buffer).digest('hex')
  const row = await one<{ id: string }>(
    `insert into media_files (owner_id, storage_key, provider, original_name, mime_type, size_bytes, checksum, kind)
     values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
    [opts.ownerId, key, env.STORAGE_DRIVER, opts.fileName.slice(0, 200), sniffed, opts.buffer.length, checksum, kind],
  )
  return { id: row!.id, kind, key, mimeType: sniffed, size: opts.buffer.length }
}

export async function getMediaForUser(mediaId: string, userId: string, action: 'view' | 'download' = 'view') {
  const row = await one<{
    id: string
    owner_id: string
    storage_key: string
    original_name: string
    mime_type: string
    size_bytes: string
    kind: MediaDTO['kind']
    created_at: Date
    deleted_at: Date | null
  }>(
    `select mf.id, mf.owner_id, mf.storage_key, mf.original_name, mf.mime_type, mf.size_bytes, mf.kind, mf.created_at, mf.deleted_at
     from media_files mf where mf.id = $1`,
    [mediaId],
  )
  if (!row || row.deleted_at) throw notFound('Media not found')
  const authorized =
    row.owner_id === userId ||
    Boolean(
      await one(
        `select 1 from message_attachments ma
         join conversation_participants cp on cp.conversation_id = (select conversation_id from messages where id = ma.message_id)
         where ma.media_id = $1 and cp.user_id = $2 and cp.left_at is null limit 1`,
        [mediaId, userId],
      ),
    ) ||
    Boolean(await one(`select 1 from statuses where media_id = $1 and user_id = $2`, [mediaId, userId])) ||
    Boolean(await one(`select 1 from channel_updates cu join channels c on c.id = cu.channel_id where cu.media_id = $1 and c.owner_id = $2`, [mediaId, userId]))
  if (!authorized) throw forbidden('You do not have access to this file')
  await query(`insert into media_access (media_id, user_id, action) values ($1,$2,$3)`, [mediaId, userId, action])
  return {
    id: row.id,
    ownerId: row.owner_id,
    storageKey: row.storage_key,
    name: row.original_name,
    mimeType: row.mime_type,
    size: Number(row.size_bytes),
    kind: row.kind,
    createdAt: row.created_at.toISOString(),
  }
}

export async function signedDownload(mediaId: string, userId: string) {
  const media = await getMediaForUser(mediaId, userId, 'download')
  return { url: await storage.signedUrl(media.storageKey, 5 * 60_000), media }
}

export async function listUserMedia(userId: string, kind?: string) {
  const rows = await many<{
    id: string
    kind: string
    original_name: string
    size_bytes: string
    created_at: Date
    storage_key: string
  }>(
    `select id, kind, original_name, size_bytes, created_at, storage_key from media_files
     where owner_id = $1 and deleted_at is null ${kind ? 'and kind = $2' : ''}
     order by created_at desc limit 200`,
    kind ? [userId, kind] : [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    name: r.original_name,
    size: Number(r.size_bytes),
    createdAt: r.created_at.toISOString(),
    url: `/api/media/${r.id}/download`,
  }))
}

export async function softDeleteMedia(mediaId: string, userId: string) {
  const row = await one<{ owner_id: string; storage_key: string }>(
    `select owner_id, storage_key from media_files where id = $1 and deleted_at is null`,
    [mediaId],
  )
  if (!row) throw notFound('Media not found')
  if (row.owner_id !== userId) throw forbidden('You can only delete your own files')
  await query(`update media_files set deleted_at = now() where id = $1`, [mediaId])
  return { deleted: true }
}

export async function storageSummary(userId: string) {
  const rows = await many<{ kind: string; total: string; count: string }>(
    `select kind, sum(size_bytes) as total, count(*) as count from media_files
     where owner_id = $1 and deleted_at is null group by kind`,
    [userId],
  )
  return rows.map((r) => ({ kind: r.kind, bytes: Number(r.total), count: Number(r.count) }))
}
