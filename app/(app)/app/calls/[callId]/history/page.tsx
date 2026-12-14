import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { callTimeline, getCall } from '@/lib/services/calls'
import { Page, Panel } from '@/components/layout/page'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Call history' }
export const dynamic = 'force-dynamic'

export default async function CallHistoryDetailPage({ params }: { params: Promise<{ callId: string }> }) {
  const { callId } = await params
  const auth = await requireUser(`/app/calls/${callId}/history`)
  const call = await getCall(callId, auth.userId).catch(() => null)
  if (!call) notFound()
  const timeline = await callTimeline(callId, auth.userId)
  return (
    <Page title="Call events" description={call.status} back={{ href: `/app/calls/${callId}`, label: 'call' }}>
      <Panel title="Event log">
        <ul className="space-y-1.5 text-[12.5px]">
          {timeline.map((event) => (
            <li key={event.id} className="flex justify-between gap-2">
              <span>{event.type}{event.user ? ` · ${event.user}` : ''}</span>
              <span className="text-[var(--muted)]">{formatDateTime(event.createdAt)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </Page>
  )
}
