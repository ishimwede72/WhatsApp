import { requireUser } from '@/lib/auth/session'
import { listCategories } from '@/lib/services/business'
import { Page } from '@/components/layout/page'
import { ProductForm } from '@/components/business/product-form'

export const metadata = { title: 'New product' }
export const dynamic = 'force-dynamic'

export default async function NewProductPage() {
  const auth = await requireUser('/app/business/catalog/new')
  const categories = await listCategories(auth.userId)
  return (
    <Page title="New product" description="Add to your catalog" back={{ href: '/app/business/catalog', label: 'catalog' }}>
      <ProductForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
    </Page>
  )
}
