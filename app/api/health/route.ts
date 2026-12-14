import { NextResponse } from 'next/server'
import { healthCheck } from '@/lib/db'

export const runtime = 'nodejs'

export async function GET() {
  const db = await healthCheck()
  const body = {
    status: db.ok ? 'ok' : 'degraded',
    uptime: Math.round(process.uptime()),
    dependencies: {
      database: db.ok ? `up (${db.latencyMs}ms)` : `down: ${db.error}`,
      redis: process.env.REDIS_URL ? 'configured' : 'in-process fallback',
      storage: process.env.STORAGE_DRIVER ?? 'local',
    },
  }
  return NextResponse.json(body, { status: db.ok ? 200 : 503 })
}
