import Link from 'next/link'
import { ArrowDownLeft, ArrowUpRight, PhoneCall, PhoneOutgoing, Video } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { callHistory } from '@/lib/services/calls'
import { Page, Note } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { cn } from '@/lib/utils/cn'
import { formatCallDuration, relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'Calls' }
export const dynamic = 'force-dynamic'

export default async function CallsPage() {
  const auth = await requireUser('/app/calls')
  const calls = await callHistory(auth.userId)
  const missed = calls.filter((c) => c.status === 'missed').length
  return (
    <Page
      title="Calls"
      description={`${calls.length} recent · ${missed} missed`}
      action={
        <Link
          href="/app/calls/new"
          aria-label="New call"
          className="grid h-10 w-10 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] dark:hover:bg-[#374248]"
        >
          <PhoneOutgoing className="h-[21px] w-[21px]" aria-hidden />
        </Link>
      }
    >
      <div className="flex gap-2 overflow-x-auto no-scrollbar border-b border-[var(--divider)] bg-[var(--surface)] px-3 pb-2.5 pt-1">
        {[
          ['all', 'All'],
          ['missed', 'Missed'],
          ['incoming', 'Incoming'],
          ['outgoing', 'Outgoing'],
          ['favorites', 'Favourites'],
        ].map(([filter, label]) => {
          const active = filter === 'all'
          return (
            <Link
              key={filter}
              href={filter === 'all' ? '/app/calls' : `/app/calls/${filter}`}
              aria-current={active ? 'page' : undefined}
              className={
                active
                  ? 'shrink-0 rounded-full bg-[var(--primary-soft)] px-3 py-[5px] text-[13px] text-[var(--primary)] dark:bg-[#103529] dark:text-[#00a884]'
                  : 'shrink-0 rounded-full bg-[var(--divider)] px-3 py-[5px] text-[13px] text-[var(--text-secondary)] hover:bg-[var(--border)] dark:bg-[#202c33] dark:hover:bg-[#2a3942]'
              }
            >
              {label}
            </Link>
          )
        })}
      </div>

      {calls.length === 0 ? (
        <div className="px-4 py-8">
          <EmptyState
            icon={<PhoneCall className="h-5 w-5" aria-hidden />}
            title="No calls yet"
            description="Voice and video calls you make or receive appear here."
          />
        </div>
      ) : (
        <ul className="bg-[var(--surface)]" aria-label="Recent calls">
          {calls.map((call) => {
            const isMissed = call.status === 'missed'
            return (
              <li key={call.id}>
                <Link href={`/app/calls/${call.id}`} className="wa-listrow">
                  <Avatar name={call.peerName} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className={isMissed ? 'block truncate text-[16px] text-[var(--error)]' : 'wa-title block truncate'}>
                      {call.peerName}
                    </span>
                    <span className="wa-sub flex items-center gap-1 truncate">
                      {call.direction === 'outgoing' ? (
                        <ArrowUpRight
                          className={cn('h-[15px] w-[15px] shrink-0', isMissed ? 'text-[var(--error)]' : 'text-[#25d366]')}
                          aria-hidden
                        />
                      ) : (
                        <ArrowDownLeft
                          className={cn('h-[15px] w-[15px] shrink-0', isMissed ? 'text-[var(--error)]' : 'text-[#25d366]')}
                          aria-hidden
                        />
                      )}
                      {call.status === 'missed' ? 'Missed' : call.direction === 'outgoing' ? 'Outgoing' : 'Incoming'}
                      {call.durationSeconds ? ` · ${formatCallDuration(call.durationSeconds)}` : ''}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="wa-meta">{relativeTime(call.startedAt)} ago</span>
                    {call.type === 'video' ? (
                      <Video className="h-[19px] w-[19px] text-[var(--text-secondary)]" aria-hidden />
                    ) : (
                      <PhoneCall className="h-[19px] w-[19px] text-[var(--text-secondary)]" aria-hidden />
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-3 space-y-3 bg-[var(--surface)] px-4 py-4">
        <div className="grid grid-cols-2 gap-2 text-[14px]">
          <Link className="rounded-[7.5px] bg-[var(--bg)] px-3 py-2.5 font-medium dark:bg-[#182229]" href="/app/calls/history">
            Full history
          </Link>
          <Link className="rounded-[7.5px] bg-[var(--bg)] px-3 py-2.5 font-medium dark:bg-[#182229]" href="/app/calls/links">
            Call links
          </Link>
        </div>
        <Note>
          Calls use WebRTC with the STUN servers in your configuration. Without a TURN server, calls between restrictive
          networks can fail — that is a network limitation, not a hidden success.
        </Note>
      </div>
    </Page>
  )
}
