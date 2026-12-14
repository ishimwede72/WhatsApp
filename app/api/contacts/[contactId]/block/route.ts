import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { getContact } from '@/lib/services/contacts'
import { blockUser, unblockUser } from '@/lib/services/users'

export const runtime = 'nodejs'

export const POST = withApi({ auth: 'required' }, async (ctx) => {
  const contact = await getContact(ctx.auth.userId, ctx.params.contactId!)
  await blockUser(ctx.auth.userId, contact.contact_user_id)
  return ok({ blocked: true })
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  const contact = await getContact(ctx.auth.userId, ctx.params.contactId!)
  await unblockUser(ctx.auth.userId, contact.contact_user_id)
  return ok({ blocked: false })
})
