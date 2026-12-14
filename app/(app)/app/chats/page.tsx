import Link from 'next/link'
import { ChevronRight, Lock, MessageSquarePlus } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listConversations } from '@/lib/services/conversations'

export const metadata = { title: 'Chats' }

export default async function ChatsHomePage() {
  const auth = await requireUser('/app/chats')
  const conversations = await listConversations(auth.userId, 'all')
  const recent = conversations.slice(0, 3)

  return (
    <div className="flex h-full flex-col bg-[var(--surface)]">
      <header className="flex h-[59px] shrink-0 items-center gap-3 bg-[var(--header)] px-4 dark:bg-[#202c33]">
        <h1 className="text-[16px] font-medium text-[var(--text)]">WhatsApp Messenger</h1>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mb-6 flex items-end gap-3 text-[var(--text-muted)]" aria-hidden>
          {/* Simple illustration of the WhatsApp Web "no chat selected" screen */}
          <svg width="128" height="104" viewBox="0 0 128 104" fill="none">
            <rect x="1" y="1" width="96" height="72" rx="10" stroke="currentColor" strokeWidth="2" opacity="0.55" />
            <path d="M12 16h60M12 30h44M12 44h52" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.4" />
            <rect x="31" y="31" width="96" height="72" rx="10" fill="var(--surface)" stroke="currentColor" strokeWidth="2" opacity="0.85" />
            <path d="M44 48h56M44 62h40M44 76h30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
            <circle cx="112" cy="92" r="12" fill="var(--primary)" />
            <path d="M107 92l3.5 3.5L118 88" stroke="var(--primary-contrast)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <h2 className="text-[32px] font-light tracking-tight text-[var(--text)]">WhatsApp Messenger</h2>
        <p className="mt-3 max-w-[40ch] text-[14px] leading-relaxed text-[var(--text-secondary)]">
          {conversations.length
            ? `You have ${conversations.length} conversation${conversations.length === 1 ? '' : 's'} on this device. Select a chat on the left to start messaging.`
            : 'Send and receive messages without keeping your phone online. Pick a chat on the left, or start a new one.'}
        </p>

        <ul className="mt-6 w-full max-w-[420px] space-y-2 text-left lg:hidden">
          {recent.map((conversation) => (
            <li key={conversation.id}>
              <Link href={`/app/chat/${conversation.id}`} className="wa-listrow rounded-[7.5px] border border-[var(--divider)]">
                <span className="min-w-0 flex-1">
                  <span className="wa-title block truncate">{conversation.title}</span>
                  <span className="wa-meta block">
                    {conversation.unreadCount ? `${conversation.unreadCount} unread` : 'No new messages'}
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link
            href="/app/chats/new"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-4 py-2 text-[14px] font-medium text-[var(--primary-contrast)] hover:bg-[var(--primary-hover)]"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden /> Start a chat
          </Link>
          <Link
            href="/app/chats/archived"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-[14px] font-medium text-[var(--text)] hover:bg-[var(--bg)]"
          >
            Archived chats
          </Link>
        </div>

        <p className="mt-10 flex items-center gap-1.5 text-[13px] text-[var(--text-muted)]">
          <Lock className="h-3.5 w-3.5" aria-hidden /> Messages travel over TLS and are stored in your own PostgreSQL
          database.
        </p>
      </div>
    </div>
  )
}
