import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser, getParticipants } from '@/lib/services/conversations'
import { listMessages } from '@/lib/services/messages'
import { ConversationWorkspace } from '@/components/chat/conversation-workspace'
import { relativeTime } from '@/lib/utils/time'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ conversationId: string }>
}): Promise<Metadata> {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  return { title: conversation?.title ?? 'Conversation' }
}

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const { messages, nextCursor } = await listMessages({
    conversationId,
    viewerId: auth.userId,
    limit: 40,
  })
  const participants = await getParticipants(conversationId)
  const others = participants.filter((p) => p.user_id !== auth.userId)
  const subtitle =
    conversation.type === 'group'
      ? `${participants.length} members`
      : others[0]?.presence === 'online'
        ? 'online'
        : others[0]?.last_seen_at
          ? `last seen ${relativeTime(others[0].last_seen_at)} ago`
          : 'offline'

  return (
    <ConversationWorkspace
      conversationId={conversationId}
      currentUserId={auth.userId}
      initialMessages={messages}
      initialCursor={nextCursor}
      title={conversation.title}
      subtitle={subtitle}
      avatarUrl={conversation.avatarUrl}
      isGroup={conversation.type === 'group'}
      presence={conversation.presence}
    />
  )
}
