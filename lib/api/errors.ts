export type ErrorCode =
  | 'validation_failed'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'payload_too_large'
  | 'unprocessable'
  | 'rate_limited'
  | 'internal_error'
  | 'service_unavailable'

const STATUS: Record<ErrorCode, number> = {
  validation_failed: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  payload_too_large: 413,
  unprocessable: 422,
  rate_limited: 429,
  internal_error: 500,
  service_unavailable: 503,
}

export class ApiError extends Error {
  readonly code: ErrorCode
  readonly status: number
  readonly fields?: Record<string, string>
  readonly expose: boolean

  constructor(code: ErrorCode, message: string, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = STATUS[code]
    this.fields = fields
    this.expose = true
  }
}

export const badRequest = (message = 'Invalid request', fields?: Record<string, string>) =>
  new ApiError('validation_failed', message, fields)
export const unauthenticated = (message = 'Sign in to continue') => new ApiError('unauthenticated', message)
export const forbidden = (message = 'You do not have access to this resource') => new ApiError('forbidden', message)
export const notFound = (message = 'Not found') => new ApiError('not_found', message)
export const conflict = (message = 'Conflicting state') => new ApiError('conflict', message)
export const unprocessable = (message = 'This action is not allowed right now') => new ApiError('unprocessable', message)
export const rateLimited = (message = 'Too many requests, slow down') => new ApiError('rate_limited', message)
export const unavailable = (message = 'Service temporarily unavailable') => new ApiError('service_unavailable', message)

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  const message = error instanceof Error ? error.message : 'Unexpected error'
  return new ApiError('internal_error', message)
}
