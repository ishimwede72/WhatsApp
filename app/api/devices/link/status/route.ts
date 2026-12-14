import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { badRequest } from '@/lib/api/errors'
import { getLinkStatus } from '@/lib/services/devices'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'optional' }, async (ctx) => {
  const code = ctx.query.get('code')
  if (!code) throw badRequest('A link code is required')
  return ok(await getLinkStatus(code))
})
