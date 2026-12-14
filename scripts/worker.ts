import { startWorker } from '@/lib/services/worker'

startWorker()
// eslint-disable-next-line no-console
console.log('[worker] running (Ctrl+C to stop)')
setInterval(() => undefined, 60_000)
