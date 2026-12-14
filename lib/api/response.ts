import { NextResponse } from 'next/server'
import { ApiError } from './errors'

export type Meta = Record<string, unknown>

export function ok<T>(data: T, init?: { status?: number; meta?: Meta; headers?: Record<string, string> }) {
  return NextResponse.json(
    { data, error: null, ...(init?.meta ? { meta: init.meta } : {}) },
    { status: init?.status ?? 200, headers: init?.headers },
  )
}

export function created<T>(data: T, headers?: Record<string, string>) {
  return ok(data, { status: 201, headers })
}

export function noContent() {
  return new NextResponse(null, { status: 204 })
}

export function fail(error: ApiError, requestId?: string) {
  const headers: Record<string, string> = {}
  if (requestId) headers['x-request-id'] = requestId
  if (error.code === 'rate_limited') headers['Retry-After'] = '60'
  return NextResponse.json(
    {
      data: null,
      error: {
        code: error.code,
        message: error.expose ? error.message : 'Unexpected error',
        ...(error.fields ? { fields: error.fields } : {}),
        ...(requestId ? { requestId } : {}),
      },
    },
    { status: error.status, headers },
  )
}
