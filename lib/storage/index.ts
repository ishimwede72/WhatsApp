import fs from 'node:fs/promises'
import path from 'node:path'
import { createReadStream } from 'node:fs'
import { env } from '@/lib/env'
import { signUrl, verifyUrl } from '@/lib/auth/tokens'

export type StoredObject = { storageKey: string; size: number; provider: 'local' | 's3' }

export interface StorageAdapter {
  put(key: string, data: Buffer, contentType: string): Promise<StoredObject>
  getStream(key: string): Promise<NodeJS.ReadableStream>
  exists(key: string): Promise<boolean>
  remove(key: string): Promise<void>
  signedUrl(key: string, ttlMs: number): Promise<string>
}

const ROOT = path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR)

function safeKey(key: string) {
  if (!/^[a-zA-Z0-9/_.-]+$/.test(key) || key.includes('..')) throw new Error('Invalid storage key')
  return key
}

class LocalDiskAdapter implements StorageAdapter {
  async put(key: string, data: Buffer): Promise<StoredObject> {
    const target = path.join(ROOT, safeKey(key))
    await fs.mkdir(path.dirname(target), { recursive: true })
    await fs.writeFile(target, data)
    return { storageKey: key, size: data.byteLength, provider: 'local' }
  }
  async getStream(key: string) {
    const target = path.join(ROOT, safeKey(key))
    await fs.access(target)
    return createReadStream(target)
  }
  async exists(key: string) {
    try {
      await fs.access(path.join(ROOT, safeKey(key)))
      return true
    } catch {
      return false
    }
  }
  async remove(key: string) {
    await fs.rm(path.join(ROOT, safeKey(key)), { force: true })
  }
  async signedUrl(key: string, ttlMs: number) {
    const exp = Date.now() + ttlMs
    const { sig, exp: expSeconds } = signUrl(key, exp)
    return `/api/media/by-key/${key}?exp=${expSeconds}&sig=${sig}`
  }
}

/**
 * S3 adapter is intentionally explicit: it is only used when the operator configures the
 * S3_* variables. Without credentials it throws, so we never silently pretend to store files.
 */
class S3Adapter implements StorageAdapter {
  async put(): Promise<StoredObject> {
    throw new Error('S3 storage is configured but the S3 client is not bundled in this build')
  }
  async getStream(): Promise<NodeJS.ReadableStream> {
    throw new Error('S3 storage is configured but the S3 client is not bundled in this build')
  }
  async exists() {
    return false
  }
  async remove() {
    throw new Error('S3 storage is configured but the S3 client is not bundled in this build')
  }
  async signedUrl(): Promise<string> {
    throw new Error('S3 storage is configured but the S3 client is not bundled in this build')
  }
}

export const storage: StorageAdapter = env.STORAGE_DRIVER === 's3' ? new S3Adapter() : new LocalDiskAdapter()

export function verifySignedKey(key: string, exp: string | null, sig: string | null) {
  return verifyUrl(key, exp, sig)
}

export const MIME_KINDS: Record<string, 'image' | 'video' | 'audio' | 'document'> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
  'image/avif': 'image',
  'video/mp4': 'video',
  'video/webm': 'video',
  'video/quicktime': 'video',
  'audio/mpeg': 'audio',
  'audio/ogg': 'audio',
  'audio/wav': 'audio',
  'audio/webm': 'audio',
  'audio/mp4': 'audio',
  'application/pdf': 'document',
  'application/zip': 'document',
  'text/plain': 'document',
  'text/csv': 'document',
  'application/msword': 'document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'document',
  'application/vnd.ms-excel': 'document',
  'application/vnd.ms-powerpoint': 'document',
}

/** Magic-byte sniffing: never trust the client-provided Content-Type alone. */
export function sniffMime(buffer: Buffer, fallback: string): string {
  const hex = buffer.subarray(0, 12).toString('hex')
  if (hex.startsWith('ffd8ff')) return 'image/jpeg'
  if (hex.startsWith('89504e47')) return 'image/png'
  if (hex.startsWith('47494638')) return 'image/gif'
  if (buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'image/webp'
  if (hex.startsWith('25504446')) return 'application/pdf'
  if (buffer.subarray(4, 8).toString() === 'ftyp') return fallback.startsWith('audio') ? 'audio/mp4' : 'video/mp4'
  if (hex.startsWith('504b0304')) return fallback
  if (hex.startsWith('1a45dfa3')) return 'video/webm'
  if (buffer.subarray(0, 3).toString() === 'ID3') return 'audio/mpeg'
  return fallback
}
