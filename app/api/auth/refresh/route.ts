import { withApi } from '@/lib/api/handler'
import { query } from '@/lib/db'
import { opaqueToken } from '@/lib/utils/ids'
import { sha256 } from '@/lib/auth/tokens'
import { fromNow, DAY } from '@/lib/utils/time'
import { SESSION_COOKIE } from '@/lib/auth/session'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

/** Rotates the session token hash (defeats long-lived token theft) and extends expiry. */
export const POST = withApi({ auth: 'required' }, async (ctx) => {
  const token = opaqueToken(32)
  const expiresAt = fromNow(30 * DAY)
  await query(`update sessions set token_hash = $1, expires_at = $2, last_used_at = now() where id = $3`, [
    sha256(token),
    expiresAt,
    ctx.auth.sessionId,
  ])
  const res = NextResponse.json({ data: { expiresAt }, error: null })
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.APP_URL?.startsWith('https') ?? false,
    path: '/',
    expires: expiresAt,
  })
  return res
})
