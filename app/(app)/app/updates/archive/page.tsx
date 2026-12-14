import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listStatusFeed } from '@/lib/services/status'
import { Page, Panel } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Status archive' }
export const dynamic = 'force-dynamic'

export default async function UpdatesArchivePage() {
  const auth = await requireUser('/app/updates/archive')
  const items = await listStatusFeed(auth.userId, 'archive')
  return (
    <Page title="Status archive" description="Expired updates are archived, not deleted" back={{ href: '/app/updates', label: 'updates' }}>
      {items.length === 0 ? (
        <EmptyState title="Nothing here" description="This list fills up as status updates move through their lifecycle." />
      ) : (
        <Panel title={`${items.length} update${items.length === 1 ? '' : 's'}`}>
          <ul className="divide-y divide-[var(--divider)]">
            {items.map((status) => (
              <li key={status.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={status.userName} src={status.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link href={`/app/status/${status.id}`} className="block truncate text-[13.5px] font-medium">{status.userName}</Link>
                  <p className="truncate text-[12px] text-[var(--text-secondary)]">{status.caption ?? status.content ?? status.type}</p>
                </div>
                <span className="shrink-0 text-[11px] text-[var(--muted)]">{formatDateTime(status.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
