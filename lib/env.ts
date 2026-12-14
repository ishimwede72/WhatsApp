import { z } from 'zod'

/**
 * Runtime configuration. Parsed once at import time so misconfiguration fails fast
 * and loudly instead of surfacing as a 500 later.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_URL: z.string().url().default('http://localhost:3000'),
  /** Space-separated origins allowed to embed the app in an iframe (preview shells). Empty = deny. */
  EMBED_ANCESTORS: z.string().optional(),
  DATABASE_URL: z
    .string()
    .default('postgresql://postgres:postgres@127.0.0.1:5432/postgres?sslmode=disable'),
  DATABASE_SSL: z.enum(['disable', 'require', 'auto']).default('auto'),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(8),
  REDIS_URL: z.string().optional(),
  SESSION_SECRET: z.string().min(16).default('dev-only-session-secret-change-me-please-32chars'),
  SOCKET_TICKET_SECRET: z.string().min(16).default('dev-only-socket-secret-change-me-please-32chars'),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  STORAGE_LOCAL_DIR: z.string().default('var/uploads'),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  STUN_URLS: z.string().default('stun:stun.l.google.com:19302'),
  TURN_URL: z.string().optional(),
  TURN_USERNAME: z.string().optional(),
  TURN_CREDENTIAL: z.string().optional(),
  MAIL_DRIVER: z.enum(['outbox', 'smtp']).default('outbox'),
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default('no-reply@example.com'),
  AI_PROVIDER: z.enum(['none', 'openai-compatible']).default('none'),
  AI_BASE_URL: z.string().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  ALLOW_PROD_SEED: z.coerce.boolean().default(false),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(25 * 1024 * 1024),
  JOBS_INLINE: z.coerce.boolean().default(true),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
})

function build() {
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    // Errors are printed without values so secrets never reach logs.
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Invalid environment configuration -> ${issues}`)
  }
  const env = parsed.data
  if (env.NODE_ENV === 'production') {
    const problems: string[] = []
    if (env.SESSION_SECRET.length < 32) problems.push('SESSION_SECRET must be >= 32 chars')
    if (env.SOCKET_TICKET_SECRET.length < 32) problems.push('SOCKET_TICKET_SECRET must be >= 32 chars')
    if (env.STORAGE_DRIVER === 's3' && !env.S3_BUCKET) problems.push('S3_BUCKET required for s3 storage')
    if (problems.length) throw new Error(`Refusing to start in production: ${problems.join('; ')}`)
  }
  return env
}

export const env = build()
export const isProd = env.NODE_ENV === 'production'
export const isTest = env.NODE_ENV === 'test'
export const isDev = env.NODE_ENV === 'development'

export function iceServers() {
  const servers: { urls: string | string[]; username?: string; credential?: string }[] = [
    { urls: env.STUN_URLS.split(',').map((s) => s.trim()).filter(Boolean) },
  ]
  if (env.TURN_URL) {
    servers.push({
      urls: env.TURN_URL,
      username: env.TURN_USERNAME,
      credential: env.TURN_CREDENTIAL,
    })
  }
  return servers
}
