import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getProduct } from '@/lib/services/business'
import { Page, Panel } from '@/components/layout/page'
import { Badge } from '@/components/ui'
import { ProductDeleteButton } from '@/components/business/product-delete-button'

export const metadata = { title: 'Product' }
export const dynamic = 'force-dynamic'

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params
  const auth = await requireUser(`/app/business/catalog/${productId}`)
  const product = await getProduct(auth.userId, productId).catch(() => null)
  if (!product) notFound()
  return (
    <Page title={product.name} description={product.categoryName ?? 'Uncategorised'} back={{ href: '/app/business/catalog', label: 'catalog' }} action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href={`/app/business/catalog/${productId}/edit`}>Edit</Link>}>
      <div className="space-y-4">
        <Panel title="Product">
          <p className="text-[13px] text-[var(--text-secondary)]">{product.description ?? 'No description.'}</p>
          <dl className="mt-3 grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Price</dt><dd className="tabular-nums">{(product.priceCents / 100).toFixed(2)} {product.currency}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Availability</dt><dd><Badge tone={product.isAvailable ? 'success' : 'neutral'}>{product.isAvailable ? 'available' : 'hidden'}</Badge></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Added</dt><dd>{new Date(product.createdAt).toLocaleDateString()}</dd></div>
          </dl>
        </Panel>
        <ProductDeleteButton productId={productId} />
      </div>
    </Page>
  )
}
