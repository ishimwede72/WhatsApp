import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { z } from 'zod'
import { deleteProduct, getProduct, updateProduct } from '@/lib/services/business'
import { notFound } from '@/lib/api/errors'

export const runtime = 'nodejs'

const patch = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  priceCents: z.coerce.number().int().min(0).max(100_000_000).optional(),
  currency: z.string().length(3).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  isAvailable: z.boolean().optional(),
})

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  const product = await getProduct(ctx.auth.userId, ctx.params.productId!)
  if (!product) throw notFound('Product not found')
  return ok(product)
})

export const PATCH = withApi({ auth: 'required', body: patch }, async (ctx) => {
  return ok(await updateProduct(ctx.auth.userId, ctx.params.productId!, ctx.body))
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await deleteProduct(ctx.auth.userId, ctx.params.productId!))
})
