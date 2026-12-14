import { requireUser } from '@/lib/auth/session'
import { listContacts } from '@/lib/services/contacts'
import { Page, Note } from '@/components/layout/page'
import { StartCallPanel } from '@/components/call/start-call-panel'

export const metadata = { title: 'New call' }

export default async function NewCallPage({ searchParams }: { searchParams: Promise<{ contact?: string; type?: string }> }) {
  const { contact, type } = await searchParams
  const auth = await requireUser('/app/calls/new')
  const contacts = await listContacts(auth.userId)
  return (
    <Page title="New call" description="Voice or video, one to one or up to four people" back={{ href: '/app/calls', label: 'calls' }}>
      <div className="space-y-4">
        <StartCallPanel contacts={contacts} preselect={contact ?? null} initialType={type === 'video' ? 'video' : 'voice'} />
        <Note>Microphone and camera access is requested by the browser only once you start the call.</Note>
      </div>
    </Page>
  )
}
