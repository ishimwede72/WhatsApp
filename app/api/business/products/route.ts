import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { z } from 'zod'
import { createProduct, listProducts } from '@/lib/services/business'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listProducts(ctx.auth.userId, ctx.query.get('categoryId') ?? undefined))
})

export const POST = withApi(
  {
    auth: 'required',
    body: z.object({
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().max(2000).optional(),
      priceCents: z.coerce.number().int().min(0).max(100_000_000),
      currency: z.string().length(3),
      categoryId: z.string().uuid().nullable().optional(),
      isAvailable: z.boolean().optional(),
    }),
  },
  async (ctx) => created(await createProduct(ctx.auth.userId, ctx.body)),
)
