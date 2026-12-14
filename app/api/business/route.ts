import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getBusinessProfile, upsertBusinessProfile } from '@/lib/services/business'

export const runtime = 'nodejs'

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().max(60).optional(),
  description: z.string().trim().max(1000).optional(),
  address: z.string().trim().max(300).optional(),
  website: z.string().url().max(300).optional().or(z.literal('')),
  email: z.string().email().max(200).optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional(),
})

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getBusinessProfile(ctx.auth.userId))
})

export const PUT = withApi({ auth: 'required', body: schema }, async (ctx) => {
  const body = { ...ctx.body, website: ctx.body.website || undefined, email: ctx.body.email || undefined }
  return ok(await upsertBusinessProfile(ctx.auth.userId, body))
})
