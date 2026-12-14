import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { many } from '@/lib/db'
import { env } from '@/lib/env'

export const runtime = 'nodejs'

/** Honest capability report: the UI uses this instead of pretending features exist. */
export const GET = withApi({ auth: 'required' }, async () => {
  const flags = await many<{ key: string; enabled: boolean; description: string | null }>(
    `select key, enabled, description from feature_flags order by key`,
  )
  return ok({
    flags,
    runtime: {
      storage: env.STORAGE_DRIVER,
      mail: env.MAIL_DRIVER,
      jobs: env.JOBS_INLINE ? 'inline' : 'worker',
      realtime: process.env.REDIS_URL ? 'socket.io + redis adapter' : 'socket.io (single process)',
      calls: env.TURN_URL ? 'webrtc with turn' : 'webrtc (stun only, no turn relay)',
      ai: env.AI_PROVIDER === 'none' ? 'not configured' : env.AI_PROVIDER,
      maxUploadBytes: env.UPLOAD_MAX_BYTES,
    },
  })
})
