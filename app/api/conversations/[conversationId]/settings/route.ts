import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getConversationForUser, setArchived, setFavorite, setMuted, setPinned } from '@/lib/services/conversations'

export const runtime = 'nodejs'

const body = z.object({
  archived: z.boolean().optional(),
  muted: z.boolean().optional(),
  favorite: z.boolean().optional(),
  pinned: z.boolean().optional(),
  muteUntil: z.string().datetime().nullable().optional(),
})

export const PATCH = withApi({ auth: 'required', body }, async (ctx) => {
  const id = ctx.params.conversationId!
  await getConversationForUser(id, ctx.auth.userId)
  if (ctx.body.archived !== undefined) await setArchived(id, ctx.auth.userId, ctx.body.archived)
  if (ctx.body.muted !== undefined) {
    const hours = ctx.body.muted
      ? ctx.body.muteUntil
        ? Math.max(1, Math.round((new Date(ctx.body.muteUntil).getTime() - Date.now()) / 3600_000))
        : 8760
      : 0
    await setMuted(id, ctx.auth.userId, hours)
  }
  if (ctx.body.favorite !== undefined) await setFavorite(id, ctx.auth.userId, ctx.body.favorite)
  if (ctx.body.pinned !== undefined) await setPinned(id, ctx.auth.userId, ctx.body.pinned)
  return ok(await getConversationForUser(id, ctx.auth.userId))
})
