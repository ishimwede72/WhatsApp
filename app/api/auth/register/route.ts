import { withApi } from '@/lib/api/handler'
import { created } from '@/lib/api/response'
import { signUpSchema } from '@/lib/validation/schemas'
import { signUp } from '@/lib/services/auth'
import { SESSION_COOKIE } from '@/lib/auth/session'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'optional', body: signUpSchema, limit: { limit: 5, windowMs: 15 * 60_000 } }, async (ctx) => {
  const result = await signUp(
    {
      name: ctx.body.name,
      email: ctx.body.email || null,
      phone: ctx.body.phone || null,
      password: ctx.body.password,
      acceptTerms: ctx.body.acceptTerms,
    },
    { ip: ctx.ip, userAgent: ctx.userAgent },
  )
  const res = created({
    userId: result.userId,
    needsVerification: result.needsVerification,
    devCodes: result.devCodes,
    expiresAt: result.session.expiresAt,
  })
  const response = new NextResponse(res.body, { status: 201, headers: res.headers })
  response.cookies.set(SESSION_COOKIE, result.session.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.APP_URL?.startsWith('https') ?? false,
    path: '/',
    expires: result.session.expiresAt,
  })
  return response
})
