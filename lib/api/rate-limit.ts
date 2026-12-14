import { rateLimited } from './errors'
import { env } from '@/lib/env'

/**
 * Fixed-window rate limiter. Uses Redis when configured (multi-instance correct), otherwise an
 * in-process map that is cleaned lazily. Both expose the same async interface.
 */
type Bucket = { count: number; resetAt: number }
const memory = new Map<string, Bucket>()

let redis: import('ioredis').Redis | null = null
let redisReady = false

async function getRedis() {
  if (!env.REDIS_URL || redisReady) return redis
  const { default: Redis } = await import('ioredis')
  redis = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 })
  try {
    await redis.connect()
    redisReady = true
  } catch {
    redis = null
  }
  return redis
}

export type RateLimitOptions = { key: string; limit: number; windowMs: number }

export async function consume({ key, limit, windowMs }: RateLimitOptions): Promise<{
  allowed: boolean
  remaining: number
  resetAt: number
}> {
  const client = await getRedis()
  const now = Date.now()
  if (client) {
    const redisKey = `rl:${key}:${Math.floor(now / windowMs)}`
    const count = await client.incr(redisKey)
    if (count === 1) await client.pexpire(redisKey, windowMs)
    const ttl = await client.pttl(redisKey)
    return { allowed: count <= limit, remaining: Math.max(0, limit - count), resetAt: now + Math.max(ttl, 0) }
  }
  const bucket = memory.get(key)
  if (!bucket || bucket.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs }
  }
  bucket.count += 1
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count), resetAt: bucket.resetAt }
}

export async function enforce(options: RateLimitOptions) {
  const result = await consume(options)
  if (!result.allowed) {
    throw rateLimited(`Rate limit exceeded. Try again in ${Math.ceil((result.resetAt - Date.now()) / 1000)}s`)
  }
  return result
}

export function resetRateLimits() {
  memory.clear()
}
