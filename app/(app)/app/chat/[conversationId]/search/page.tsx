import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser } from '@/lib/services/conversations'
import { ChatSearch } from '@/components/chat/chat-search'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Search in chat' }

export default async function ConversationSearchPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/search`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  return (
    <Page title="Search this chat" description={conversation.title ?? undefined} back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      <ChatSearch conversationId={conversationId} />
    </Page>
  )
}
