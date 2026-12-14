import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { importContacts } from '@/lib/services/contacts'

export const runtime = 'nodejs'

const bodySchema = z.object({
  csv: z.string().min(3).max(200_000),
  dryRun: z.boolean().default(true),
})

export const POST = withApi({ auth: 'required', body: bodySchema, limit: { limit: 10, windowMs: 600_000 } }, async (ctx) => {
  return ok(await importContacts(ctx.auth.userId, ctx.body.csv, ctx.body.dryRun))
})
