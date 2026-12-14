import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { joinByInviteCode } from '@/lib/services/groups'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required', body: z.object({ code: z.string().trim().min(4).max(24) }) }, async (ctx) => {
  return ok(await joinByInviteCode(ctx.body.code, ctx.auth.userId))
})
