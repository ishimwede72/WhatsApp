import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listStatusFeed } from '@/lib/services/status'
import { Page, Panel } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'Status' }
export const dynamic = 'force-dynamic'

export default async function StatusPage() {
  const auth = await requireUser('/app/status')
  const items = await listStatusFeed(auth.userId, 'recent')
  return (
    <Page title="Status" description="Everything that is live right now" action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/updates/create">Add status</Link>}>
      <div className="space-y-4">
        {items.length === 0 ? (
          <EmptyState title="No status updates" description="When you or your contacts post an update, it shows up here." />
        ) : (
          <Panel title={`${items.length} live update${items.length === 1 ? '' : 's'}`}>
            <ul className="divide-y divide-[var(--divider)]">
              {items.map((status) => (
                <li key={status.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={status.userName} src={status.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/status/${status.id}`} className="block truncate text-[13.5px] font-medium">{status.userName}</Link>
                    <p className="truncate text-[12px] text-[var(--text-secondary)]">{status.type === 'text' ? status.content : status.caption ?? status.type}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--muted)]">{relativeTime(status.createdAt)} ago</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </Page>
  )
}
