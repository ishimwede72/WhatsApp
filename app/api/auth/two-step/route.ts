import { withApi } from '@/lib/api/handler'
import { twoStepSchema } from '@/lib/validation/schemas'
import { completeTwoStep } from '@/lib/services/auth'
import { SESSION_COOKIE } from '@/lib/auth/session'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'optional', body: twoStepSchema, limit: { limit: 10, windowMs: 10 * 60_000 } }, async (ctx) => {
  const result = await completeTwoStep(ctx.body.challengeId, ctx.body.code, { ip: ctx.ip, userAgent: ctx.userAgent })
  const res = NextResponse.json({ data: { userId: result.userId }, error: null })
  res.cookies.set(SESSION_COOKIE, result.session.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.APP_URL?.startsWith('https') ?? false,
    path: '/',
    expires: result.session.expiresAt,
  })
  return res
})
