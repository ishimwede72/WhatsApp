import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg'
import { env } from '@/lib/env'

/**
 * Single connection pool for the whole process. Works with any Postgres wire-compatible
 * server: Supabase, RDS, local Postgres, or the PGlite dev server (`npm run db:dev`).
 */
declare global {
  var __oryxPool: Pool | undefined
}

function sslConfig(): false | { rejectUnauthorized: boolean } {
  if (env.DATABASE_SSL === 'disable') return false
  if (env.DATABASE_SSL === 'require') return { rejectUnauthorized: false }
  // auto: enable for remote hosts, disable for loopback
  try {
    const host = new URL(env.DATABASE_URL).hostname
    if (host === '127.0.0.1' || host === 'localhost') return false
  } catch {
    /* fall through */
  }
  return { rejectUnauthorized: false }
}

export const pool: Pool =
  global.__oryxPool ??
  new Pool({
    connectionString: env.DATABASE_URL,
    ssl: sslConfig(),
    max: env.DATABASE_POOL_MAX,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    application_name: 'whatsapp-app',
  })
if (env.NODE_ENV !== 'production') global.__oryxPool = pool

pool.on('error', (err) => {
  console.error('[db] idle client error', err.message)
})

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params as never)
}

/** Returns the single row or null. */
export async function one<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const res = await pool.query<T>(text, params as never)
  return res.rows[0] ?? null
}

/** Returns all rows. */
export async function many<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const res = await pool.query<T>(text, params as never)
  return res.rows
}

/**
 * Transaction helper. Callbacks must use the provided client so every statement shares
 * the transaction. Rolls back on throw.
 */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      /* connection may already be gone */
    }
    throw error
  } finally {
    client.release()
  }
}

export async function healthCheck(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const start = Date.now()
  try {
    await query('select 1')
    return { ok: true, latencyMs: Date.now() - start }
  } catch (error) {
    return { ok: false, latencyMs: Date.now() - start, error: (error as Error).message }
  }
}

export async function closePool() {
  await pool.end()
}
