import { requireUser } from '@/lib/auth/session'
import { Page, Panel, Note } from '@/components/layout/page'
import { CallRoom } from '@/components/call/call-room'

export const metadata = { title: 'Join call' }

export default async function JoinCallPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams
  await requireUser(`/app/calls/join?code=${code ?? ''}`)
  return (
    <Page title="Join a call" description={code ? `Room ${code}` : 'No room code supplied'} back={{ href: '/app/calls', label: 'calls' }}>
      <div className="space-y-4">
        {code ? (
          <CallRoom code={code} />
        ) : (
          <Panel title="Missing room code">
            <p className="text-[13px] text-[var(--text-secondary)]">Open the invite link you received, or create your own call link.</p>
          </Panel>
        )}
        <Note>Joining a room asks for microphone permission immediately.</Note>
      </div>
    </Page>
  )
}
