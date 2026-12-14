import Link from 'next/link'
import { Plus } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listStatusFeed } from '@/lib/services/status'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { relativeTime } from '@/lib/utils/time'
import { StatusRing } from '@/components/status/status-ring'

export const metadata = { title: 'Updates' }
export const dynamic = 'force-dynamic'

export default async function UpdatesPage() {
  const auth = await requireUser('/app/updates')
  const [recent, mine, viewed] = await Promise.all([
    listStatusFeed(auth.userId, 'recent'),
    listStatusFeed(auth.userId, 'mine'),
    listStatusFeed(auth.userId, 'viewed'),
  ])

  return (
    <Page
      title="Updates"
      description="Status disappears after 24 hours"
      action={
        <Link href="/app/updates/create" className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-3 py-2 text-[12.5px] font-semibold text-[var(--primary-contrast)]">
          <Plus className="h-4 w-4" aria-hidden /> Status
        </Link>
      }
    >
      <div className="space-y-4">
        <Panel title="My status">
          {mine.length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)]">
              You have no active status. <Link className="font-semibold text-[var(--primary)]" href="/app/updates/create">Add one</Link> to share text, a photo or a video for 24 hours.
            </p>
          ) : (
            <ul className="space-y-2">
              {mine.map((status) => (
                <li key={status.id} className="flex items-center gap-3">
                  <StatusRing viewed={false} size="sm">
                    <Avatar name={auth.user.name} src={status.avatarUrl} size="xs" />
                  </StatusRing>
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/status/${status.id}`} className="block truncate text-[13px] font-medium">
                      {status.type === 'text' ? status.content : status.caption ?? status.type}
                    </Link>
                    <p className="text-[11.5px] text-[var(--muted)]">{relativeTime(status.createdAt)} ago · {status.viewers} viewer{status.viewers === 1 ? '' : 's'}</p>
                  </div>
                  <Link className="text-[11.5px] font-semibold text-[var(--primary)]" href={`/app/status/${status.id}/viewers`}>Viewers</Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Stats items={[
          { label: 'Active', value: String(recent.length), hint: 'from people you follow' },
          { label: 'Viewed', value: String(viewed.length), hint: 'already seen' },
          { label: 'Mine', value: String(mine.length), hint: 'live now' },
          { label: 'Retention', value: '24h', hint: 'then archived' },
        ]} />

        <Panel title="Recent updates">
          {recent.length === 0 ? (
            <EmptyState title="No recent updates" description="Updates from your contacts appear here for 24 hours." />
          ) : (
            <ul className="space-y-2">
              {recent.map((status) => (
                <li key={status.id} className="flex items-center gap-3">
                  <StatusRing viewed={status.viewedByMe} size="sm">
                    <Avatar name={status.userName} src={status.avatarUrl} size="xs" />
                  </StatusRing>
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/status/${status.id}`} className="block truncate text-[13px] font-medium">{status.userName}</Link>
                    <p className="text-[11.5px] text-[var(--muted)]">{relativeTime(status.createdAt)} ago</p>
                  </div>
                  <Link className="text-[11.5px] font-semibold text-[var(--primary)]" href={`/app/status/${status.id}`}>Open</Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="grid grid-cols-2 gap-2 text-[13px]">
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/updates/recent">Recent</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/updates/viewed">Viewed</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/updates/archive">Archive</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/updates/privacy">Privacy</Link>
        </div>
        <Note>Status updates are visible to the audience you pick when posting. There is no encryption of status media beyond transport security — see docs/security.md.</Note>
      </div>
    </Page>
  )
}
