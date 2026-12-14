import { many, one, query } from '@/lib/db'
import { forbidden, notFound } from '@/lib/api/errors'

export async function getBusinessProfile(userId: string) {
  return one<{
    id: string
    user_id: string
    name: string
    category: string | null
    description: string | null
    address: string | null
    website: string | null
    email: string | null
    phone: string | null
    hours: unknown
  }>(`select * from business_profiles where user_id = $1`, [userId])
}

export async function upsertBusinessProfile(
  userId: string,
  input: {
    name: string
    category?: string
    description?: string
    address?: string
    website?: string
    email?: string
    phone?: string
  },
) {
  await query(`insert into user_profiles (user_id, is_business, business_name) values ($1,true,$2)
               on conflict (user_id) do update set is_business = true, business_name = excluded.business_name`, [userId, input.name])
  await query(
    `insert into business_profiles (user_id, name, category, description, address, website, email, phone)
     values ($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict (user_id) do update set name = excluded.name, category = excluded.category,
       description = excluded.description, address = excluded.address, website = excluded.website,
       email = excluded.email, phone = excluded.phone, updated_at = now()`,
    [userId, input.name, input.category ?? null, input.description ?? null, input.address ?? null, input.website ?? null, input.email ?? null, input.phone ?? null],
  )
  return getBusinessProfile(userId)
}

export async function listProducts(userId: string, categoryId?: string) {
  const rows = await many<{
    id: string
    name: string
    description: string | null
    price_cents: number
    currency: string
    is_available: boolean
    category_id: string | null
    category_name: string | null
    image_url: string | null
    created_at: Date
  }>(
    `select p.*, cc.name as category_name from catalog_products p
     left join catalog_categories cc on cc.id = p.category_id
     where p.owner_id = $1 ${categoryId ? 'and p.category_id = $2' : ''} order by p.created_at desc`,
    categoryId ? [userId, categoryId] : [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    priceCents: r.price_cents,
    currency: r.currency,
    isAvailable: r.is_available,
    categoryId: r.category_id,
    categoryName: r.category_name,
    imageUrl: r.image_url,
    createdAt: r.created_at.toISOString(),
  }))
}

export async function getProduct(userId: string, productId: string) {
  const product = await one<{ id: string; owner_id: string; name: string }>(
    `select id, owner_id, name from catalog_products where id = $1`,
    [productId],
  )
  if (!product) throw notFound('Product not found')
  const rows = await listProducts(product.owner_id)
  return rows.find((p) => p.id === productId) ?? null
}

export async function createProduct(
  userId: string,
  input: { name: string; description?: string; priceCents: number; currency: string; categoryId?: string | null; isAvailable?: boolean },
) {
  const row = await one<{ id: string }>(
    `insert into catalog_products (owner_id, name, description, price_cents, currency, category_id, is_available)
     values ($1,$2,$3,$4,$5,$6,$7) returning id`,
    [userId, input.name, input.description ?? null, input.priceCents, input.currency, input.categoryId ?? null, input.isAvailable ?? true],
  )
  return { id: row!.id }
}

export async function updateProduct(
  userId: string,
  productId: string,
  patch: { name?: string; description?: string; priceCents?: number; currency?: string; categoryId?: string | null; isAvailable?: boolean },
) {
  const product = await one<{ owner_id: string }>(`select owner_id from catalog_products where id = $1`, [productId])
  if (!product) throw notFound('Product not found')
  if (product.owner_id !== userId) throw forbidden('You can only edit your own products')
  await query(
    `update catalog_products set name = coalesce($2,name), description = coalesce($3,description),
       price_cents = coalesce($4,price_cents), currency = coalesce($5,currency),
       category_id = coalesce($6, category_id), is_available = coalesce($7, is_available), updated_at = now()
     where id = $1`,
    [productId, patch.name ?? null, patch.description ?? null, patch.priceCents ?? null, patch.currency ?? null, patch.categoryId ?? null, patch.isAvailable ?? null],
  )
  return getProduct(userId, productId)
}

export async function deleteProduct(userId: string, productId: string) {
  const product = await one<{ owner_id: string }>(`select owner_id from catalog_products where id = $1`, [productId])
  if (!product) throw notFound('Product not found')
  if (product.owner_id !== userId) throw forbidden('You can only delete your own products')
  await query(`delete from catalog_products where id = $1`, [productId])
  return { deleted: true }
}

export async function listCategories(userId: string) {
  const rows = await many<{ id: string; name: string; position: number; product_count: string }>(
    `select cc.id, cc.name, cc.position,
            (select count(*) from catalog_products p where p.category_id = cc.id) as product_count
     from catalog_categories cc where cc.owner_id = $1 order by cc.position, cc.name`,
    [userId],
  )
  return rows.map((r) => ({ id: r.id, name: r.name, position: r.position, productCount: Number(r.product_count) }))
}

export async function createCategory(userId: string, name: string) {
  const row = await one<{ id: string }>(
    `insert into catalog_categories (owner_id, name, position)
     values ($1,$2, coalesce((select max(position)+1 from catalog_categories where owner_id = $1), 0))
     on conflict (owner_id, name) do update set name = excluded.name returning id`,
    [userId, name],
  )
  return { id: row!.id }
}

export async function deleteCategory(userId: string, categoryId: string) {
  await query(`delete from catalog_categories where id = $1 and owner_id = $2`, [categoryId, userId])
  return { deleted: true }
}
