import { requireUser } from '@/lib/auth/session'
import { listConversations } from '@/lib/services/conversations'
import { Page, Rows, Row } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { Archive } from 'lucide-react'
import { relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'Archived chats' }

export default async function ArchivedChatsPage() {
  const auth = await requireUser('/app/chats/archived')
  const conversations = await listConversations(auth.userId, 'archived')
  return (
    <Page title="Archived" description={`${conversations.length} archived conversation${conversations.length === 1 ? '' : 's'}`} back={{ href: '/app/chats', label: 'chats' }}>
      {conversations.length === 0 ? (
        <EmptyState
          icon={<Archive className="h-6 w-6" aria-hidden />}
          title="Nothing archived"
          description="Archive a conversation from its menu and it will wait here, muted and out of the way."
        />
      ) : (
        <Rows>
          {conversations.map((c) => (
            <Row key={c.id} title={c.title} description={c.lastMessagePreview} meta={c.lastMessageAt ? relativeTime(c.lastMessageAt) : null} href={`/app/chat/${c.id}`} />
          ))}
        </Rows>
      )}
    </Page>
  )
}
