import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listStatusFeed } from '@/lib/services/status'
import { Page, Panel, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'My status' }
export const dynamic = 'force-dynamic'

export default async function MyStatusPage() {
  const auth = await requireUser('/app/updates/my-status')
  const mine = await listStatusFeed(auth.userId, 'mine')
  return (
    <Page title="My status" back={{ href: '/app/updates', label: 'updates' }} action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/updates/create">Add</Link>}>
      {mine.length === 0 ? (
        <EmptyState title="No active status" description="Statuses you post appear here until they expire." />
      ) : (
        <Panel title={`${mine.length} active`}>
          <ul className="divide-y divide-[var(--divider)]">
            {mine.map((status) => (
              <li key={status.id} className="py-2.5">
                <Link href={`/app/status/${status.id}`} className="block text-[13.5px] font-medium">
                  {status.type === 'text' ? status.content : status.caption ?? status.type}
                </Link>
                <p className="text-[11.5px] text-[var(--muted)]">
                  {relativeTime(status.createdAt)} ago · {status.viewers} viewer{status.viewers === 1 ? '' : 's'} · expires in {relativeTime(status.expiresAt)}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="mt-4">
        <Note>A status stays live for 24 hours from publishing, then moves to your archive.</Note>
      </div>
    </Page>
  )
}
