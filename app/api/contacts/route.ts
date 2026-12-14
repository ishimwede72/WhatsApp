import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { contactSchema } from '@/lib/validation/schemas'
import { addContact, listContacts } from '@/lib/services/contacts'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const filter = ctx.query.get('filter') === 'favorites' ? 'favorites' : 'all'
  const contacts = await listContacts(ctx.auth.userId, filter)
  return ok(contacts, { meta: { count: contacts.length, filter } })
})

export const POST = withApi({ auth: 'required', body: contactSchema }, async (ctx) => {
  const result = await addContact(ctx.auth.userId, ctx.body)
  return created(result)
})
