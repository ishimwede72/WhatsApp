import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getCall } from '@/lib/services/calls'
import { Page, Panel, Note } from '@/components/layout/page'
import { CallControls } from '@/components/call/call-controls'

export const metadata = { title: 'Call settings' }
export const dynamic = 'force-dynamic'

export default async function CallSettingsPage({ params }: { params: Promise<{ callId: string }> }) {
  const { callId } = await params
  const auth = await requireUser(`/app/calls/${callId}/settings`)
  const call = await getCall(callId, auth.userId).catch(() => null)
  if (!call) notFound()
  return (
    <Page title="Call settings" back={{ href: `/app/calls/${callId}`, label: 'call' }}>
      <div className="space-y-4">
        <Panel title="Device controls">
          <CallControls callId={callId} compact />
        </Panel>
        <Panel title="ICE configuration">
          <ul className="space-y-1 text-[12.5px] text-[var(--text-secondary)]">
            {call.iceServers.map((server, index) => (
              <li key={index} className="font-mono text-[11.5px]">{JSON.stringify(server.urls)}</li>
            ))}
            {call.iceServers.length === 0 ? <li>No ICE servers configured — calls will only work on the same network.</li> : null}
          </ul>
        </Panel>
        <Note>Add a TURN server in the environment to support calls across restrictive NATs.</Note>
      </div>
    </Page>
  )
}
