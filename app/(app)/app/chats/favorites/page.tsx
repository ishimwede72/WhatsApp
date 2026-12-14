import Link from 'next/link'
import { MessageSquare } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listConversations } from '@/lib/services/conversations'
import { Page, Rows, Row } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Favorites' }
export const dynamic = 'force-dynamic'

export default async function ChatsFavoritesPage() {
  const auth = await requireUser('/app/chats/favorites')
  const chats = await listConversations(auth.userId, 'favorites')
  return (
    <Page title="Favorites" description={`${chats.length} conversation${chats.length === 1 ? '' : 's'}`} back={{ href: '/app/chats', label: 'chats' }}>
      {chats.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" aria-hidden />}
          title="Nothing here"
          description="Chats you marked as favorites. Start a new chat to fill this list."
          action={<Link className="text-[13px] font-semibold text-[var(--primary)]" href="/app/chats/new">New chat</Link>}
        />
      ) : (
        <Rows>
          {chats.map((chat) => (
            <Row
              key={chat.id}
              title={chat.title ?? 'Conversation'}
              description={chat.lastMessagePreview ?? 'No messages yet'}
              meta={chat.lastMessageAt ? formatDateTime(chat.lastMessageAt) : ''}
              href={`/app/chat/${chat.id}`}
            />
          ))}
        </Rows>
      )}
    </Page>
  )
}
