import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { callTimeline, getCall } from '@/lib/services/calls'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'
import { formatCallDuration, formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Call' }
export const dynamic = 'force-dynamic'

export default async function CallPage({ params }: { params: Promise<{ callId: string }> }) {
  const { callId } = await params
  const auth = await requireUser(`/app/calls/${callId}`)
  const call = await getCall(callId, auth.userId).catch(() => null)
  if (!call) notFound()
  const timeline = await callTimeline(callId, auth.userId)
  return (
    <Page title={`${call.type === 'video' ? 'Video' : 'Voice'} call`} description={call.status} back={{ href: '/app/calls', label: 'calls' }}>
      <div className="space-y-4">
        <Panel title="Participants">
          <ul className="divide-y divide-[var(--divider)]">
            {call.participants.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={p.name} src={p.avatarUrl} size="xs" />
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{p.name}</span>
                <Badge tone={p.state === 'joined' ? 'success' : p.state === 'rejected' ? 'error' : 'neutral'}>{p.state}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Summary">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Started</dt><dd>{formatDateTime(call.startedAt)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Answered</dt><dd>{call.answeredAt ? formatDateTime(call.answeredAt) : 'not answered'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Duration</dt><dd>{formatCallDuration(call.durationSeconds)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Topology</dt><dd>{call.topology}</dd></div>
          </dl>
        </Panel>
        <Panel title="Timeline">
          <ul className="space-y-1.5 text-[12.5px]">
            {timeline.map((event) => (
              <li key={event.id} className="flex justify-between gap-2">
                <span>{event.type}{event.user ? ` · ${event.user}` : ''}</span>
                <span className="text-[var(--muted)]">{formatDateTime(event.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="flex gap-2 text-[12.5px]">
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2 font-medium" href={`/app/calls/${callId}/voice`}>Voice room</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2 font-medium" href={`/app/calls/${callId}/video`}>Video room</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2 font-medium" href={`/app/calls/${callId}/participants`}>Participants</Link>
        </div>
        <Note>Call signalling goes over Socket.IO; media is peer-to-peer WebRTC. No call audio or video is stored on the server.</Note>
      </div>
    </Page>
  )
}
