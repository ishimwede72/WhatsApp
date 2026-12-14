import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listCallLinks } from '@/lib/services/calls'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Call links' }
export const dynamic = 'force-dynamic'

export default async function CallLinksPage() {
  const auth = await requireUser('/app/calls/links')
  const links = await listCallLinks(auth.userId)
  return (
    <Page title="Call links" description="Reusable rooms anyone with the link can join" back={{ href: '/app/calls', label: 'calls' }} action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/calls/create-link">Create link</Link>}>
      {links.length === 0 ? (
        <EmptyState title="No call links" description="Create a link to share a room without scheduling." />
      ) : (
        <Panel title={`${links.length} link${links.length === 1 ? '' : 's'}`}>
          <ul className="divide-y divide-[var(--divider)]">
            {links.map((link) => (
              <li key={link.id} className="py-2.5">
                <p className="text-[13.5px] font-medium">{link.title ?? 'Call link'}</p>
                <p className="font-mono text-[11.5px] text-[var(--muted)]">{link.code}</p>
                <p className="text-[11.5px] text-[var(--text-secondary)]">
                  {link.joinPolicy} · created {formatDateTime(link.createdAt)}{link.expiresAt ? ` · expires ${formatDateTime(link.expiresAt)}` : ''}
                </p>
                <Link className="text-[12px] font-semibold text-[var(--primary)]" href={link.url}>Join room</Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
