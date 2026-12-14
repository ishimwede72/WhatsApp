import { ChatSidebar } from '@/components/chat/chat-sidebar'
import { requireUser } from '@/lib/auth/session'
import { unreadCount } from '@/lib/services/messages'

export default async function ChatsLayout({ children }: { children: React.ReactNode }) {
  const auth = await requireUser('/app/chats')
  const unread = await unreadCount(auth.userId)
  return (
    <div className="flex h-full min-h-0 overflow-hidden md:rounded-tl-[10px]">
      <aside className="hidden w-[360px] shrink-0 flex-col bg-[var(--surface)] lg:flex xl:w-[420px] xl:min-w-[400px]">
        <ChatSidebar unread={unread} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
