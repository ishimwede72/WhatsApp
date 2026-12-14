import { withApi } from '@/lib/api/handler'
import { ok, created } from '@/lib/api/response'
import { z } from 'zod'
import { createCategory, deleteCategory, listCategories } from '@/lib/services/business'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await listCategories(ctx.auth.userId))
})

export const POST = withApi({ auth: 'required', body: z.object({ name: z.string().trim().min(1).max(60) }) }, async (ctx) => {
  return created(await createCategory(ctx.auth.userId, ctx.body.name))
})

export const DELETE = withApi({ auth: 'required' }, async (ctx) => {
  return ok(await deleteCategory(ctx.auth.userId, ctx.query.get('id') ?? ''))
})
