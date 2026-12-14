import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listProducts } from '@/lib/services/business'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge, EmptyState } from '@/components/ui'

export const metadata = { title: 'Catalog' }
export const dynamic = 'force-dynamic'

export default async function CatalogPage() {
  const auth = await requireUser('/app/business/catalog')
  const products = await listProducts(auth.userId)
  return (
    <Page
      title="Catalog"
      description={`${products.length} product${products.length === 1 ? '' : 's'}`}
      back={{ href: '/app/business', label: 'business' }}
      action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/business/catalog/new">Add</Link>}
    >
      {products.length === 0 ? (
        <EmptyState title="Catalog is empty" description="Add your first product to share it in chats." action={<Link className="text-[13px] font-semibold text-[var(--primary)]" href="/app/business/catalog/new">Add product</Link>} />
      ) : (
        <Panel title="Products">
          <ul className="divide-y divide-[var(--divider)]">
            {products.map((product) => (
              <li key={product.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <Link href={`/app/business/catalog/${product.id}`} className="block truncate text-[13.5px] font-medium">{product.name}</Link>
                  <p className="truncate text-[11.5px] text-[var(--muted)]">{product.categoryName ?? 'Uncategorised'} · {(product.priceCents / 100).toFixed(2)} {product.currency}</p>
                </div>
                <Badge tone={product.isAvailable ? 'success' : 'neutral'}>{product.isAvailable ? 'available' : 'hidden'}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="mt-3"><Note>Products are only visible to you until you share them; there is no public storefront page in this build.</Note></div>
    </Page>
  )
}
