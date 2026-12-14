'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Input, Button, EmptyState, Avatar } from '@/components/ui'
import { api } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'
import type { ConversationSummary } from '@/lib/services/conversations'

export function ChatSearchPanel() {
  const [q, setQ] = useState('')
  const [items, setItems] = useState<ConversationSummary[] | null>(null)
  const [pending, setPending] = useState(false)

  async function run(event: React.FormEvent) {
    event.preventDefault()
    if (!q.trim()) return
    setPending(true)
    try {
      const res = await api.get<ConversationSummary[]>(`/api/conversations?filter=all`)
      const term = q.trim().toLowerCase()
      setItems(
        res.data.filter(
          (chat) =>
            (chat.title ?? '').toLowerCase().includes(term) ||
            (chat.lastMessagePreview ?? '').toLowerCase().includes(term),
        ),
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={run} className="flex gap-2">
        <Input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search your chats" aria-label="Search your chats" data-chat-search />
        <Button type="submit" loading={pending} disabled={!q.trim()}>Search</Button>
      </form>
      {items === null ? (
        <p className="text-[12.5px] text-[var(--text-secondary)]">Type a name or words from the last message.</p>
      ) : items.length === 0 ? (
        <EmptyState title="No chats matched" description={`Nothing in your list matches “${q}”.`} />
      ) : (
        <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          {items.map((chat) => (
            <li key={chat.id}>
              <Link href={`/app/chat/${chat.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--divider)]">
                <Avatar name={chat.title ?? 'Chat'} src={chat.avatarUrl} size="xs" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{chat.title}</span>
                  <span className="block truncate text-[11.5px] text-[var(--muted)]">{chat.lastMessagePreview ?? 'No messages yet'}</span>
                </span>
                <span className="shrink-0 text-[11px] text-[var(--muted)]">{chat.lastMessageAt ? formatDateTime(chat.lastMessageAt) : ''}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
