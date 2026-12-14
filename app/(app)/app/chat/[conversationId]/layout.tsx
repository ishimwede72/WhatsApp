import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { assertMember, getConversationForUser } from '@/lib/services/conversations'
import { ChatSidebar } from '@/components/chat/chat-sidebar'
import { unreadCount } from '@/lib/services/messages'

export default async function ConversationLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ conversationId: string }>
}) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}`)
  try {
    await assertMember(conversationId, auth.userId)
  } catch {
    notFound()
  }
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const unread = await unreadCount(auth.userId)
  return (
    <div className="flex h-full min-h-0 overflow-hidden md:rounded-tl-[10px]">
      <aside className="hidden w-[360px] shrink-0 flex-col bg-[var(--surface)] lg:flex xl:w-[420px] xl:min-w-[400px]">
        <ChatSidebar unread={unread} activeId={conversationId} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
