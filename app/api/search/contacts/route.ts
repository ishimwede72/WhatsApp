import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { searchContacts } from '@/lib/services/search'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const q = (ctx.query.get('q') ?? '').trim()
  const rows = q ? await searchContacts(ctx.auth.userId, q) : []
  return ok(
    rows.map((r) => ({
      id: (r as { id: string }).id,
      name: (r as { name: string }).name,
      about: (r as { about: string | null }).about,
      avatarUrl: (r as { avatar_key: string | null }).avatar_key ? `/api/media/by-key/${(r as { avatar_key: string }).avatar_key}` : null,
    })),
    { meta: { count: rows.length } },
  )
})
