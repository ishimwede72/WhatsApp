import { requireUser } from '@/lib/auth/session'
import { listCategories } from '@/lib/services/business'
import { Page } from '@/components/layout/page'
import { CategoryManager } from '@/components/business/category-manager'

export const metadata = { title: 'Catalog categories' }
export const dynamic = 'force-dynamic'

export default async function CatalogCategoriesPage() {
  const auth = await requireUser('/app/business/catalog/categories')
  const categories = await listCategories(auth.userId)
  return (
    <Page title="Categories" description={`${categories.length} categor${categories.length === 1 ? 'y' : 'ies'}`} back={{ href: '/app/business/catalog', label: 'catalog' }}>
      <CategoryManager categories={categories} />
    </Page>
  )
}
