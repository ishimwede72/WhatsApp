/**
 * `npm run dev` — starts the local Postgres wire server (unless DATABASE_URL points
 * elsewhere), applies migrations, then boots the custom Next.js + Socket.IO server.
 */
import { spawn } from 'node:child_process'

const externalDb = process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('127.0.0.1')

function run(command: string, args: string[]) {
  return spawn(command, args, { stdio: 'inherit', env: process.env, shell: false })
}

async function waitForPort(host: string, port: number, timeoutMs = 30_000) {
  const net = await import('node:net')
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const ok = await new Promise<boolean>((resolve) => {
      const socket = net.connect({ host, port })
      socket.once('connect', () => { socket.destroy(); resolve(true) })
      socket.once('error', () => resolve(false))
      setTimeout(() => { socket.destroy(); resolve(false) }, 500)
    })
    if (ok) return
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`Timed out waiting for database on ${host}:${port}`)
}

async function main() {
  let dbProc: ReturnType<typeof run> | null = null
  if (!externalDb) {
    const host = process.env.PGLITE_HOST ?? '127.0.0.1'
    const port = Number(process.env.PGLITE_PORT ?? 5432)
    dbProc = run('node', ['--import', 'tsx', 'scripts/pglite-server.ts'])
    dbProc.on('exit', (code) => {
      if (code && code !== 0) console.error('[dev] database server exited', code)
    })
    await waitForPort(host, port)
    console.log('[dev] database ready')
  }

  const migrate = run('node', ['--import', 'tsx', 'scripts/migrate.ts'])
  await new Promise<void>((resolve, reject) => {
    migrate.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('migration failed'))))
  })

  const web = run('node', ['--import', 'tsx', 'server.ts'])
  web.on('exit', (code) => {
    dbProc?.kill('SIGTERM')
    process.exit(code ?? 0)
  })
}

main().catch((error) => {
  console.error('[dev] failed:', error.message)
  process.exit(1)
})
