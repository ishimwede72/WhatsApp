import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { callHistory } from '@/lib/services/calls'
import { Page, Panel } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { formatCallDuration, formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Outgoing calls' }
export const dynamic = 'force-dynamic'

export default async function CallsOutgoingPage() {
  const auth = await requireUser('/app/calls/outgoing')
  const calls = await callHistory(auth.userId, 'outgoing')
  return (
    <Page title="Outgoing calls" description={`${calls.length} call${calls.length === 1 ? '' : 's'}`} back={{ href: '/app/calls', label: 'calls' }}>
      {calls.length === 0 ? (
        <EmptyState title="Nothing here" description="Calls that match this filter will appear here." />
      ) : (
        <Panel>
          <ul className="divide-y divide-[var(--divider)]">
            {calls.map((call) => (
              <li key={call.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={call.peerName} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link href={`/app/calls/${call.id}`} className="block truncate text-[13.5px] font-medium">{call.peerName}</Link>
                  <p className="text-[12px] text-[var(--text-secondary)]">{call.type} · {call.status}{call.durationSeconds ? ` · ${formatCallDuration(call.durationSeconds)}` : ''}</p>
                </div>
                <span className="shrink-0 text-[11px] text-[var(--muted)]">{formatDateTime(call.startedAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
