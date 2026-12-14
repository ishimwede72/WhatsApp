import { withApi } from '@/lib/api/handler'
import { created } from '@/lib/api/response'
import { createLinkRequest } from '@/lib/services/devices'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'optional', limit: { limit: 10, windowMs: 60_000 } }, async () => {
  return created(await createLinkRequest())
})
