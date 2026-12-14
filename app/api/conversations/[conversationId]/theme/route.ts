import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { getConversationDetails, setChatTheme } from '@/lib/services/conversations'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await getConversationDetails(ctx.params.conversationId!, ctx.auth.userId))
})

export const PATCH = withApi(
  {
    auth: 'required',
    body: z.object({
      theme: z.enum(['default', 'mint', 'sand', 'lavender', 'slate']).optional(),
      wallpaper: z.enum(['default', 'dots', 'waves']).optional(),
    }),
  },
  async (ctx) => ok(await setChatTheme(ctx.params.conversationId!, ctx.auth.userId, ctx.body)),
)
