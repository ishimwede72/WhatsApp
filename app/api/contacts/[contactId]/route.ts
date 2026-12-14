import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { deleteContact, getContact, updateContact } from '@/lib/services/contacts'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getContact(ctx.auth.userId, ctx.params.contactId!))
})

export const PATCH = withApi(
  { auth: 'required', body: z.object({ name: z.string().trim().min(1).max(60).optional(), isFavorite: z.boolean().optional() }) },
  async (ctx) => {
    return ok(await updateContact(ctx.auth.userId, ctx.params.contactId!, ctx.body))
  },
)

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await deleteContact(ctx.auth.userId, ctx.params.contactId!))
})
