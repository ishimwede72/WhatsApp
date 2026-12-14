import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser } from '@/lib/services/conversations'
import { ChatThemePicker } from '@/components/chat/chat-theme-picker'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Chat theme' }

export default async function ConversationThemePage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/theme`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  return (
    <Page title="Chat theme" description="Applies to this conversation only" back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      <ChatThemePicker conversationId={conversationId} />
    </Page>
  )
}
