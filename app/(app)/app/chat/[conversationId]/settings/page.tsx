import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationDetails, getConversationForUser } from '@/lib/services/conversations'
import { getPreferences } from '@/lib/services/settings'
import { ChatSettingsForm } from '@/components/chat/chat-settings-form'
import { Page, Note } from '@/components/layout/page'

export const metadata = { title: 'Chat settings' }

export default async function ConversationSettingsPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/settings`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const [preferences, details] = await Promise.all([getPreferences(auth.userId), getConversationDetails(conversationId, auth.userId)])
  return (
    <Page title="Chat settings" description={conversation.title ?? undefined} back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      <div className="space-y-4">
        <ChatSettingsForm
          conversationId={conversationId}
          initial={{
            muted: conversation.isMuted,
            pinned: conversation.isPinned,
            archived: conversation.isArchived,
            favorite: conversation.isFavorite,
            disappearing: details.disappearingSeconds ?? 0,
          }}
          sendOnEnter={preferences.sendOnEnter}
          density={preferences.density}
        />
        <Note>Muting hides notifications only — messages still arrive and unread counts still update.</Note>
      </div>
    </Page>
  )
}
