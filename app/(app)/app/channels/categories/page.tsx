import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listCategories } from '@/lib/services/channels'
import { Page, Panel } from '@/components/layout/page'

export const metadata = { title: 'Channel categories' }
export const dynamic = 'force-dynamic'

export default async function ChannelCategoriesPage() {
  await requireUser('/app/channels/categories')
  const categories = await listCategories()
  return (
    <Page title="Categories" back={{ href: '/app/channels', label: 'channels' }}>
      <Panel title="Browse by category">
        <ul className="divide-y divide-[var(--divider)] text-[13.5px]">
          {categories.map((category) => (
            <li key={category.category} className="flex items-center justify-between py-2.5">
              <Link className="font-medium capitalize text-[var(--primary)]" href={`/app/channels/discover?category=${encodeURIComponent(category.category)}`}>{category.category}</Link>
              <span className="text-[11.5px] text-[var(--muted)]">{category.count} channel{category.count === 1 ? '' : 's'}</span>
            </li>
          ))}
          {categories.length === 0 ? <li className="py-3 text-[var(--text-secondary)]">No channels exist yet.</li> : null}
        </ul>
      </Panel>
    </Page>
  )
}
