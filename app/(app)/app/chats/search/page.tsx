import { requireUser } from '@/lib/auth/session'
import { Page, Note } from '@/components/layout/page'
import { ChatSearchPanel } from '@/components/chat/chat-search-panel'

export const metadata = { title: 'Search chats' }
export const dynamic = 'force-dynamic'

export default async function ChatsSearchPage() {
  await requireUser('/app/chats/search')
  return (
    <Page title="Search chats" description="Find a conversation by name or last message" back={{ href: '/app/chats', label: 'chats' }}>
      <div className="space-y-4">
        <ChatSearchPanel />
        <Note>Search runs against conversations you participate in; it never exposes other people&apos;s chats.</Note>
      </div>
    </Page>
  )
}
