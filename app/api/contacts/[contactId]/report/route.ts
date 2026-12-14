import { withApi } from '@/lib/api/handler'
import { created } from '@/lib/api/response'
import { one } from '@/lib/db'
import { getContact } from '@/lib/services/contacts'
import { z } from 'zod'

export const runtime = 'nodejs'

export const POST = withApi(
  { auth: 'required', body: z.object({ reason: z.string().trim().min(3).max(200), details: z.string().trim().max(2000).optional() }) },
  async (ctx) => {
    const contact = await getContact(ctx.auth.userId, ctx.params.contactId!)
    const row = await one<{ id: string }>(
      `insert into reports (reporter_id, target_type, target_id, reason, details) values ($1,'user',$2,$3,$4) returning id`,
      [ctx.auth.userId, contact.contact_user_id, ctx.body.reason, ctx.body.details ?? null],
    )
    return created({ reportId: row!.id })
  },
)
