import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { callHistory } from '@/lib/services/calls'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'Waiting room' }
export const dynamic = 'force-dynamic'

export default async function WaitingRoomPage() {
  const auth = await requireUser('/app/calls/waiting-room')
  const ringing = (await callHistory(auth.userId, 'incoming')).filter((call) => call.status === 'ringing')
  return (
    <Page title="Waiting room" description="Calls that are ringing right now" back={{ href: '/app/calls', label: 'calls' }}>
      <div className="space-y-4">
        {ringing.length === 0 ? (
          <EmptyState title="Nobody is waiting" description="Calls you have not answered yet will appear here." />
        ) : (
          <Panel title="Ringing">
            <ul className="divide-y divide-[var(--divider)]">
              {ringing.map((call) => (
                <li key={call.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={call.peerName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/calls/${call.id}`} className="block truncate text-[13.5px] font-medium">{call.peerName}</Link>
                    <p className="text-[11.5px] text-[var(--muted)]">{call.type} call · {relativeTime(call.startedAt)} ago</p>
                  </div>
                  <Link className="text-[12px] font-semibold text-[var(--primary)]" href={`/app/calls/${call.id}/${call.type === 'video' ? 'video' : 'voice'}`}>Answer</Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Note>Ring time is limited to 60 seconds; unanswered calls become “missed” automatically.</Note>
      </div>
    </Page>
  )
}
