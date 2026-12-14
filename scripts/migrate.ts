import fs from 'node:fs'
import path from 'node:path'
import { pool, query } from '@/lib/db'

const MIGRATIONS_DIR = path.join(process.cwd(), 'lib/db/migrations')

async function main() {
  const fresh = process.argv.includes('--fresh')
  if (fresh) {
    console.log('[migrate] dropping schema public (fresh)')
    await query('drop schema public cascade; create schema public;')
  }
  await query(`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`)
  const applied = new Set((await query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name))
  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`[migrate] skip ${file}`)
      continue
    }
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
    console.log(`[migrate] applying ${file}`)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(sql)
      await client.query('insert into schema_migrations(name) values ($1)', [file])
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      console.error(`[migrate] FAILED ${file}:`, (error as Error).message)
      process.exit(1)
    } finally {
      client.release()
    }
  }
  console.log('[migrate] up to date')
  await pool.end()
}

main().catch(async (e) => {
  console.error(e)
  await pool.end()
  process.exit(1)
})
