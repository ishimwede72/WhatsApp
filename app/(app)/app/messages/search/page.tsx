import { requireUser } from '@/lib/auth/session'
import { Page, Note } from '@/components/layout/page'
import { MessageSearchPanel } from '@/components/chat/message-search-panel'

export const metadata = { title: 'Search messages' }
export const dynamic = 'force-dynamic'

export default async function MessageSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  await requireUser('/app/messages/search')
  return (
    <Page title="Search messages" description="Across every conversation you are in" back={{ href: '/app/chats', label: 'chats' }}>
      <div className="space-y-4">
        <MessageSearchPanel initialQuery={q ?? ''} />
        <Note>Messages you cannot access (not a participant, deleted for everyone) never appear in results.</Note>
      </div>
    </Page>
  )
}
