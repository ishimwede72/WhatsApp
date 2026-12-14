import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getProduct, listCategories } from '@/lib/services/business'
import { Page } from '@/components/layout/page'
import { ProductForm } from '@/components/business/product-form'

export const metadata = { title: 'Edit product' }
export const dynamic = 'force-dynamic'

export default async function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params
  const auth = await requireUser(`/app/business/catalog/${productId}/edit`)
  const [product, categories] = await Promise.all([getProduct(auth.userId, productId).catch(() => null), listCategories(auth.userId)])
  if (!product) notFound()
  return (
    <Page title={`Edit ${product.name}`} back={{ href: `/app/business/catalog/${productId}`, label: 'product' }}>
      <ProductForm
        productId={productId}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        initial={{
          name: product.name,
          description: product.description ?? '',
          price: (product.priceCents / 100).toFixed(2),
          currency: product.currency,
          categoryId: product.categoryId ?? '',
          isAvailable: product.isAvailable,
        }}
      />
    </Page>
  )
}
