import { NextResponse } from 'next/server'
import { resetRateLimits } from '@/lib/api/rate-limit'
import { isProd } from '@/lib/env'

/** Test-only helper. Not available in production builds. */
export async function POST() {
  if (isProd) return new NextResponse('Not found', { status: 404 })
  resetRateLimits()
  return NextResponse.json({ data: { reset: true }, error: null })
}
