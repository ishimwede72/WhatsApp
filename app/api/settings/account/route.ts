import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { deleteAccount, exportAccountSummary } from '@/lib/services/users'
import { badRequest } from '@/lib/api/errors'

export const runtime = 'nodejs'

export const POST = withApi(
  { auth: 'required', body: z.object({ confirm: z.literal('DELETE'), password: z.string().min(1) }) },
  async (ctx) => {
    if (ctx.body.confirm !== 'DELETE') throw badRequest('Type DELETE to confirm')
    await deleteAccount(ctx.auth.userId, ctx.body.password)
    return ok({ deleted: true })
  },
)

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await exportAccountSummary(ctx.auth.userId))
})
