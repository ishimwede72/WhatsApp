/**
 * Custom Next.js server. Exists so Socket.IO can share the HTTP server with Next's request
 * handler (one origin, one auth model, one deployable). Run with `npm start` or `npm run dev`.
 */
import { createServer } from 'node:http'
import next from 'next'
import { initRealtime } from './lib/realtime/server'
import { startWorker } from './lib/services/worker'
import { logger } from './lib/api/logger'
import { env } from './lib/env'

const port = Number(process.env.PORT ?? 3000)
const hostname = process.env.HOSTNAME ?? '0.0.0.0'
const dev = env.NODE_ENV !== 'production'

async function main() {
  const app = next({ dev, hostname, port })
  const handle = app.getRequestHandler()
  await app.prepare()

  const server = createServer((req, res) => {
    // Health probe answers before Next boots its render pipeline.
    if (req.url === '/api/health') {
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ status: 'ok', uptime: process.uptime(), env: env.NODE_ENV }))
      return
    }
    handle(req, res)
  })

  await initRealtime(server)
  if (env.JOBS_INLINE) startWorker()

  server.listen(port, hostname, () => {
    logger.info(`server listening`, { url: `http://${hostname}:${port}`, env: env.NODE_ENV })
  })

  const shutdown = async (signal: string) => {
    logger.info('shutting down', { signal })
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 8000).unref()
  }
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

main().catch((error) => {
  logger.error('server failed to start', { error: (error as Error).message })
  process.exit(1)
})
