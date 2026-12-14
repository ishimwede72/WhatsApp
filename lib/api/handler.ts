import { NextRequest } from 'next/server'
import type { ZodType } from 'zod'
import { ZodError } from 'zod'
import { randomUUID } from 'node:crypto'
import { ApiError, badRequest, toApiError, unauthenticated, forbidden } from './errors'
import { fail, ok, noContent } from './response'
import { logger } from './logger'
import { getAuthContextFromToken, SESSION_COOKIE } from '@/lib/auth/session'
import type { AuthContext } from '@/lib/auth/types'
import { enforce } from './rate-limit'

export type ApiCtx<TBody = unknown> = {
  req: NextRequest
  auth: AuthContext
  body: TBody
  query: URLSearchParams
  params: Record<string, string>
  requestId: string
  ip: string | null
  userAgent: string | null
}

type Handler<TBody> = (ctx: ApiCtx<TBody>) => Promise<Response | void>

type Options<TBody> = {
  auth?: 'required' | 'optional'
  body?: ZodType<TBody>
  /** Rate limit for this endpoint. Keys are namespaced by route. */
  limit?: { limit: number; windowMs: number; key?: (ctx: { auth: AuthContext | null; ip: string | null }) => string }
  /** Enables the same-origin check for mutating verbs (default true). */
  sameOrigin?: boolean
}

function isMutating(method: string) {
  return method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE'
}

function sameOriginOk(req: NextRequest) {
  const origin = req.headers.get('origin')
  const site = req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return false
  if (!origin) return true // non-browser clients (tests, server-to-server) send no Origin
  try {
    const allowed = new Set<string>()
    allowed.add(req.nextUrl.origin)
    const appUrl = process.env.APP_URL
    if (appUrl) allowed.add(new URL(appUrl).origin)
    const host = req.headers.get('host')
    if (host) {
      allowed.add(`${req.nextUrl.protocol}//${host}`)
      // Behind a TLS-terminating proxy the app may see http while the browser sends https;
      // compare hosts as well so same-host requests are never rejected for scheme drift.
      if (new URL(origin).host === host) return true
    }
    const forwardedProto = req.headers.get('x-forwarded-proto')
    if (host && forwardedProto) allowed.add(`${forwardedProto.split(',')[0]!.trim()}://${host}`)
    return allowed.has(origin)
  } catch {
    return false
  }
}

function zodFields(error: ZodError) {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_'
    if (!fields[key]) fields[key] = issue.message
  }
  return fields
}

/**
 * Wraps a route handler with: request id, error envelope, session resolution, CSRF-ish origin
 * check, Zod body validation and rate limiting. Route files stay tiny and consistent.
 */
export function withApi<TBody = unknown>(options: Options<TBody>, handler: Handler<TBody>) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const requestId = randomUUID()
    const log = logger.child({ requestId, route: req.nextUrl.pathname, method: req.method })
    let auth: AuthContext | null = null
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? req.headers.get('x-real-ip') ?? null
    const userAgent = req.headers.get('user-agent')

    try {
      if (isMutating(req.method) && options.sameOrigin !== false && !sameOriginOk(req)) {
        throw forbidden('Cross-origin request rejected')
      }

      const token = req.cookies.get(SESSION_COOKIE)?.value
      auth = await getAuthContextFromToken(token)
      const authMode = options.auth ?? 'required'
      if (authMode === 'required' && !auth) throw unauthenticated()

      if (options.limit) {
        const key = options.limit.key
          ? options.limit.key({ auth, ip })
          : (auth ? `user:${auth.userId}` : `ip:${ip ?? 'unknown'}`)
        await enforce({ key: `${req.nextUrl.pathname}:${key}`, limit: options.limit.limit, windowMs: options.limit.windowMs })
      }

      let body: unknown = undefined
      if (options.body) {
        const contentType = req.headers.get('content-type') ?? ''
        if (contentType.includes('application/json')) {
          const raw = await req.text()
          if (raw.length > 2_000_000) throw new ApiError('payload_too_large', 'Request body too large')
          try {
            body = raw ? JSON.parse(raw) : {}
          } catch {
            throw badRequest('Malformed JSON body')
          }
        } else if (contentType.includes('application/x-www-form-urlencoded')) {
          const form = await req.formData()
          body = Object.fromEntries(form.entries())
        } else {
          body = {}
        }
        const parsed = options.body.safeParse(body)
        if (!parsed.success) throw badRequest('Please check the highlighted fields', zodFields(parsed.error))
        body = parsed.data
      }

      const params = context?.params ? await context.params : {}
      const result = await handler({
        req,
        auth: (auth ?? ({} as AuthContext)) as AuthContext,
        body: body as TBody,
        query: req.nextUrl.searchParams,
        params,
        requestId,
        ip,
        userAgent,
      })
      if (result instanceof Response) return result
      return noContent()
    } catch (error) {
      if (error instanceof ZodError) {
        return fail(badRequest('Please check the highlighted fields', zodFields(error)), requestId)
      }
      const apiError = toApiError(error)
      if (apiError.status >= 500) {
        log.error('request failed', { error: (error as Error).message, stack: (error as Error).stack?.split('\n').slice(0, 4) })
      } else {
        log.warn('request rejected', { code: apiError.code, message: apiError.message })
      }
      return fail(apiError, requestId)
    }
  }
}

/** For public endpoints that never need a session. */
export const publicApi = <TBody = unknown>(options: Omit<Options<TBody>, 'auth'>, handler: Handler<TBody>) =>
  withApi<TBody>({ ...options, auth: 'optional' }, handler)

export { ok }
