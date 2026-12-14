/**
 * Local development database: real PostgreSQL (compiled to WASM) speaking the Postgres
 * wire protocol on 127.0.0.1:5432. This exists because Docker/native Postgres are not
 * available in the authoring sandbox; production uses a hosted PostgreSQL/Supabase URL.
 */
import { PGlite, type PGliteOptions } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import fs from 'node:fs'
import path from 'node:path'

const dataDir = process.env.PGLITE_DIR ?? '.pgdata'
const port = Number(process.env.PGLITE_PORT ?? 5432)
const host = process.env.PGLITE_HOST ?? '127.0.0.1'

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

const options: PGliteOptions = { dataDir }
const db = await PGlite.create(options)
const server = new PGLiteSocketServer({ db, port, host, maxConnections: 20 })
await server.start()

// eslint-disable-next-line no-console
console.log(`[db] PGlite wire server ready on postgresql://postgres:postgres@${host}:${port}/postgres`)
// eslint-disable-next-line no-console
console.log(`[db] data directory: ${path.resolve(dataDir)}`)

async function shutdown() {
  await server.stop()
  await db.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
