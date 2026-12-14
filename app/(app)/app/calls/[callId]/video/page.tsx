import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getCall } from '@/lib/services/calls'
import { Page, Note } from '@/components/layout/page'
import { CallRoom } from '@/components/call/call-room'

export const metadata = { title: 'Video call' }
export const dynamic = 'force-dynamic'

export default async function CallVideoPage({ params }: { params: Promise<{ callId: string }> }) {
  const { callId } = await params
  const auth = await requireUser(`/app/calls/${callId}/video`)
  const call = await getCall(callId, auth.userId).catch(() => null)
  if (!call) notFound()
  return (
    <Page title={call.type === 'video' ? 'Video call' : 'Voice call'} description={call.status} back={{ href: `/app/calls/${callId}`, label: 'call' }}>
      <div className="space-y-4">
        <CallRoom callId={callId} mode="video" iceServers={call.iceServers} participants={call.participants.map((p) => ({ id: p.id, name: p.name }))} />
        <Note>Media is peer-to-peer. The server relays signalling only, so screen sharing and mute state are per participant.</Note>
      </div>
    </Page>
  )
}
