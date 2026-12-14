import Link from 'next/link'
import { PhoneCall, Video } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { callHistory } from '@/lib/services/calls'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'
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
      action={<Link className="rounded-[var(--radius-md)] bg-[var(--primary)] px-3 py-2 text-[12.5px] font-semibold text-[var(--primary-contrast)]" href="/app/calls/new">New call</Link>}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 text-[12.5px]">
          {[
            ['all', 'All'],
            ['missed', 'Missed'],
            ['incoming', 'Incoming'],
            ['outgoing', 'Outgoing'],
            ['favorites', 'Favorites'],
          ].map(([filter, label]) => (
            <Link key={filter} className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={filter === 'all' ? '/app/calls' : `/app/calls/${filter}`}>{label}</Link>
          ))}
        </div>
        {calls.length === 0 ? (
          <EmptyState icon={<PhoneCall className="h-5 w-5" aria-hidden />} title="No calls yet" description="Voice and video calls you make or receive appear here." />
        ) : (
          <Panel title="Recent">
            <ul className="divide-y divide-[var(--divider)]">
              {calls.map((call) => (
                <li key={call.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={call.peerName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/calls/${call.id}`} className="block truncate text-[13.5px] font-medium">{call.peerName}</Link>
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      {call.direction} · {call.type} · {call.status}
                      {call.durationSeconds ? ` · ${formatCallDuration(call.durationSeconds)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--muted)]">{relativeTime(call.startedAt)} ago</span>
                  {call.status === 'missed' ? <Badge tone="error">missed</Badge> : null}
                  {call.type === 'video' ? <Video className="h-4 w-4 text-[var(--muted)]" aria-hidden /> : <PhoneCall className="h-4 w-4 text-[var(--muted)]" aria-hidden />}
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <div className="grid grid-cols-2 gap-2 text-[13px]">
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/calls/history">Full history</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/calls/links">Call links</Link>
        </div>
        <Note>
          Calls use WebRTC with the STUN servers in your configuration. Without a TURN server, calls between restrictive
          networks can fail — that is a network limitation, not a hidden success.
        </Note>
      </div>
    </Page>
  )
}
