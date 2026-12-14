import Link from 'next/link'
import { MessageCircle, Plus } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listConversations } from '@/lib/services/conversations'

export const metadata = { title: 'Chats' }

export default async function ChatsHomePage() {
  const auth = await requireUser('/app/chats')
  const conversations = await listConversations(auth.userId, 'all')
  const recent = conversations.slice(0, 3)

  return (
    <div className="flex h-full items-center justify-center bg-[var(--chat-bg)] p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
          <MessageCircle className="h-9 w-9" aria-hidden />
        </div>
        <h1 className="text-[22px] font-semibold tracking-tight">Your messages, kept in order</h1>
        <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          {conversations.length
            ? `You have ${conversations.length} conversation${conversations.length === 1 ? '' : 's'}. Pick one from the list, or start something new.`
            : 'You have no conversations yet. Find a contact or create a group to get started.'}
        </p>

        <ul className="mt-6 space-y-2 text-left">
          {recent.map((conversation) => (
            <li key={conversation.id}>
              <Link
                href={`/app/chat/${conversation.id}`}
                className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 hover:border-[var(--primary)]"
              >
                <span className="truncate text-[13.5px] font-medium">{conversation.title}</span>
                <span className="shrink-0 text-[11.5px] text-[var(--muted)]">
                  {conversation.unreadCount ? `${conversation.unreadCount} new` : 'open'}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link
            href="/app/chats/new"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--primary-contrast)] hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-4 w-4" /> Start a chat
          </Link>
          <Link
            href="/app/contacts"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[13.5px] font-semibold hover:bg-[var(--divider)]"
          >
            Browse contacts
          </Link>
        </div>
        <p className="mt-5 text-[11.5px] text-[var(--muted)]">
          Tip: press <kbd className="rounded bg-[var(--divider)] px-1">/</kbd> in the chat list to search.
        </p>
      </div>
    </div>
  )
}
