import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { signInSchema } from '@/lib/validation/schemas'
import { signIn } from '@/lib/services/auth'
import { SESSION_COOKIE } from '@/lib/auth/session'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export const POST = withApi(
  {
    auth: 'optional',
    body: signInSchema,
    limit: { limit: 8, windowMs: 15 * 60_000, key: ({ ip }) => `ip:${ip ?? 'unknown'}` },
  },
  async (ctx) => {
    const result = await signIn(
      { identifier: ctx.body.identifier, password: ctx.body.password, remember: ctx.body.remember },
      { ip: ctx.ip, userAgent: ctx.userAgent },
    )
    if (result.twoStep) {
      return ok({ twoStep: true, challengeId: result.challengeId, hasRecoveryEmail: result.hasRecoveryEmail }, { status: 423 })
    }
    const res = new NextResponse(
      JSON.stringify({ data: { userId: result.userId, expiresAt: result.session.expiresAt }, error: null }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    )
    res.cookies.set(SESSION_COOKIE, result.session.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.APP_URL?.startsWith('https') ?? false,
      path: '/',
      expires: result.session.expiresAt,
    })
    return res
  },
)
