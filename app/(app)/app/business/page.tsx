import Link from 'next/link'
import { Store } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getBusinessProfile, listProducts } from '@/lib/services/business'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'

export const metadata = { title: 'Business' }
export const dynamic = 'force-dynamic'

export default async function BusinessPage() {
  const auth = await requireUser('/app/business')
  const [profile, products] = await Promise.all([getBusinessProfile(auth.userId), listProducts(auth.userId)])
  return (
    <Page
      title="Business"
      description="Catalog and profile for business accounts"
      action={<Link className="rounded-[var(--radius-md)] bg-[var(--primary)] px-3 py-2 text-[12.5px] font-semibold text-[var(--primary-contrast)]" href="/app/business/profile/edit">{profile ? 'Edit' : 'Set up'}</Link>}
    >
      <div className="space-y-4">
        {!profile ? (
          <EmptyState
            icon={<Store className="h-5 w-5" aria-hidden />}
            title="No business profile"
            description="Add a name, category and contact details to unlock the catalog."
            action={<Link className="text-[13px] font-semibold text-[var(--primary)]" href="/app/business/profile/edit">Create business profile</Link>}
          />
        ) : (
          <>
            <Panel title={profile.name} description={profile.category ?? 'Uncategorised'}>
              <p className="text-[13px] text-[var(--text-secondary)]">{profile.description ?? 'No description yet.'}</p>
              <ul className="mt-2 grid gap-1 text-[12.5px] text-[var(--text-secondary)]">
                {profile.address ? <li>Address: {profile.address}</li> : null}
                {profile.website ? <li>Website: {profile.website}</li> : null}
                {profile.email ? <li>Email: {profile.email}</li> : null}
                {profile.phone ? <li>Phone: {profile.phone}</li> : null}
              </ul>
            </Panel>
            <Stats items={[
              { label: 'Products', value: String(products.length) },
              { label: 'Available', value: String(products.filter((p) => p.isAvailable).length) },
              { label: 'Currency', value: products[0]?.currency ?? '—' },
              { label: 'Profile', value: 'ready' },
            ]} />
          </>
        )}
        <Panel title="Catalog">
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {products.slice(0, 8).map((product) => (
              <li key={product.id} className="flex items-center justify-between gap-2 py-2">
                <Link className="min-w-0 flex-1 truncate font-medium text-[var(--primary)]" href={`/app/business/catalog/${product.id}`}>{product.name}</Link>
                <span className="tabular-nums text-[var(--text-secondary)]">{(product.priceCents / 100).toFixed(2)} {product.currency}</span>
              </li>
            ))}
            {products.length === 0 ? <li className="py-2 text-[var(--text-secondary)]">No products yet.</li> : null}
          </ul>
        </Panel>
        <div className="grid grid-cols-2 gap-2 text-[13px]">
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/business/profile">Profile</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/business/catalog">Catalog</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/business/catalog/new">Add product</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/business/catalog/categories">Categories</Link>
        </div>
        <Note>Prices are stored in minor units with an ISO currency code; no payment processor is integrated in this build.</Note>
      </div>
    </Page>
  )
}
