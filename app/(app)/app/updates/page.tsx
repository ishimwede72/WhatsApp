import Link from 'next/link'
import { Pencil, Plus } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listStatusFeed } from '@/lib/services/status'
import { Page, Stats, Note } from '@/components/layout/page'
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
      title="Status"
      description="Updates disappear after 24 hours"
      action={
        <Link
          href="/app/updates/create"
          className="grid h-10 w-10 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] dark:hover:bg-[#374248]"
          aria-label="Create status"
        >
          <Pencil className="h-[21px] w-[21px]" aria-hidden />
        </Link>
      }
    >
      <section aria-label="My status">
        <ul>
          <li>
            <Link href="/app/updates/create" className="wa-listrow gap-[13px]">
              <span className="relative inline-grid h-[52px] w-[52px] shrink-0 place-items-center">
                <Avatar name={auth.user.name} src={auth.user.avatarUrl} size="md" />
                <span className="absolute -bottom-0.5 -right-0.5 grid h-[22px] w-[22px] place-items-center rounded-full border-2 border-[var(--surface)] bg-[#25d366] text-white">
                  <Plus className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="wa-title block truncate">My status</span>
                <span className="wa-sub block truncate">
                  {mine.length
                    ? `${mine.length} update${mine.length === 1 ? '' : 's'} · ${relativeTime(mine[0].createdAt)} ago`
                    : 'Tap to add status update'}
                </span>
              </span>
            </Link>
          </li>
        </ul>
        {mine.length ? (
          <ul className="bg-[var(--surface)]" aria-label="My active updates">
            {mine.map((status) => (
              <li key={status.id} className="wa-listrow pl-[81px] hover:bg-[var(--surface)]">
                  <Link href={`/app/status/${status.id}`} className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] text-[var(--text)]">
                      {status.type === 'text' ? status.content : status.caption ?? status.type}
                    </span>
                    <span className="wa-meta block">
                      {relativeTime(status.createdAt)} ago · {status.viewers} viewer{status.viewers === 1 ? '' : 's'}
                    </span>
                  </Link>
                  <Link
                    href={`/app/status/${status.id}/viewers`}
                    className="shrink-0 text-[13px] font-medium text-[var(--primary)] dark:text-[#00a884]"
                  >
                    Viewers
                  </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <p className="wa-section-label pt-5">Recent updates</p>
      {recent.length === 0 ? (
        <div className="px-4 py-6">
          <EmptyState
            title="No recent updates"
            description="Updates from your contacts appear here for 24 hours, then move to your archive."
          />
        </div>
      ) : (
        <ul className="bg-[var(--surface)]" aria-label="Recent updates">
          {recent.map((status) => (
            <li key={status.id}>
              <Link href={`/app/status/${status.id}`} className="wa-listrow">
                <StatusRing viewed={status.viewedByMe} size="sm">
                  <Avatar name={status.userName} src={status.avatarUrl} size="xs" />
                </StatusRing>
                <span className="min-w-0 flex-1">
                  <span className="wa-title block truncate">{status.userName}</span>
                  <span className="wa-sub block truncate">{relativeTime(status.createdAt)} ago</span>
                </span>
                {!status.viewedByMe ? (
                  <span className="h-[10px] w-[10px] shrink-0 rounded-full bg-[#25d366]" aria-label="unseen" />
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {viewed.length ? (
        <>
          <p className="wa-section-label pt-5">Viewed</p>
          <ul className="bg-[var(--surface)]" aria-label="Viewed updates">
            {viewed.map((status) => (
              <li key={status.id}>
                <Link href={`/app/status/${status.id}`} className="wa-listrow">
                  <StatusRing viewed size="sm">
                    <Avatar name={status.userName} src={status.avatarUrl} size="xs" />
                  </StatusRing>
                  <span className="min-w-0 flex-1">
                    <span className="wa-title block truncate">{status.userName}</span>
                    <span className="wa-sub block truncate">{relativeTime(status.createdAt)} ago</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <div className="mt-3 space-y-3 bg-[var(--surface)] px-4 py-4">
        <Stats
          items={[
            { label: 'Active', value: String(recent.length), hint: 'from your contacts' },
            { label: 'Viewed', value: String(viewed.length), hint: 'already seen' },
            { label: 'Mine', value: String(mine.length), hint: 'live now' },
            { label: 'Retention', value: '24h', hint: 'then archived' },
          ]}
        />
        <div className="grid grid-cols-2 gap-2 text-[14px]">
          {[
            ['/app/updates/recent', 'Recent'],
            ['/app/updates/viewed', 'Viewed'],
            ['/app/updates/archive', 'Archive'],
            ['/app/updates/privacy', 'Privacy'],
          ].map(([href, label]) => (
            <Link
              key={href}
              className="rounded-[7.5px] bg-[var(--bg)] px-3 py-2.5 font-medium text-[var(--text)] dark:bg-[#182229]"
              href={href}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/app/updates/create"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)] px-4 py-2 text-[14px] font-medium text-[var(--primary-contrast)]"
          >
            <Plus className="h-4 w-4" aria-hidden /> Add status
          </Link>
        </div>
        <Note>
          Status updates are visible to the audience you pick when posting. There is no encryption of status media beyond
          transport security — see docs/security.md.
        </Note>
      </div>
    </Page>
  )
}
