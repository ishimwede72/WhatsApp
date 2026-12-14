import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { revokeSession } from '@/lib/auth/session'
import { query } from '@/lib/db'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', sameOrigin: false }, async (ctx) => {
  await revokeSession(ctx.auth.sessionId)
  await query(`insert into audit_logs (user_id, action) values ($1,'auth.logout')`, [ctx.auth.userId])
  const res = ok({ loggedOut: true })
  const response = new Response(res.body, { status: 200, headers: res.headers })
  const { cookies } = await import('next/headers')
  const store = await cookies()
  store.set('ws_session', '', { httpOnly: true, path: '/', maxAge: 0 })
  return response as never
})
