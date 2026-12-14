'use client'
import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Archive,
  BellOff,
  CheckCheck,
  MessageSquarePlus,
  Pin,
  Plus,
  Star,
  Users,
} from 'lucide-react'
import { api } from '@/lib/api/client'
import { cn } from '@/lib/utils/cn'
import { relativeTime } from '@/lib/utils/time'
import { Avatar, EmptyState, ListSkeleton, SearchField } from '@/components/ui'
import { DropdownMenu } from '@/components/ui'
import { useSession } from '@/stores/session'
import { peekSocket } from '@/lib/socket-client'

type Conversation = {
  id: string
  type: 'direct' | 'group'
  title: string
  avatarUrl: string | null
  lastMessageAt: string | null
  lastMessagePreview: string | null
  unreadCount: number
  isPinned: boolean
  isMuted: boolean
  isArchived: boolean
  isFavorite: boolean
  participantCount: number
  presence?: 'online' | 'away' | 'offline' | null
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'favorites', label: 'Favorites' },
  { key: 'groups', label: 'Groups' },
  { key: 'archived', label: 'Archived' },
] as const

export function ChatSidebar({
  unread,
  activeId,
}: {
  unread: number
  activeId?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]['key']>('all')
  const [query, setQuery] = React.useState('')
  const [items, setItems] = React.useState<Conversation[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const connected = useSession((s) => s.connected)
  const [typing, setTyping] = React.useState<Record<string, string>>({})

  const load = React.useCallback(async () => {
    try {
      const { data } = await api.get<Conversation[]>(`/api/conversations?filter=${filter}`)
      setItems(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
      setItems([])
    }
  }, [filter])

  React.useEffect(() => {
    setItems(null)
    void load()
  }, [load])

  React.useEffect(() => {
    const refresh = () => void load()
    window.addEventListener('oryx:conversations-changed', refresh)
    return () => window.removeEventListener('oryx:conversations-changed', refresh)
  }, [load])

  // Live updates: refresh previews on new messages and show typing hints.
  React.useEffect(() => {
    let socket: ReturnType<typeof peekSocket>
    const timer = window.setInterval(() => {
      const s = peekSocket()
      if (s && s !== socket) {
        socket = s
        s.on('message:new', (payload) => {
          setItems((prev) =>
            prev
              ? prev
                  .map((c) =>
                    c.id === payload.conversationId
                      ? {
                          ...c,
                          lastMessageAt: payload.message.createdAt,
                          lastMessagePreview: payload.message.content ?? 'Attachment',
                          unreadCount: c.id === activeId ? 0 : c.unreadCount + 1,
                        }
                      : c,
                  )
                  .sort((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''))
              : prev,
          )
          setTyping((prev) => {
            const next = { ...prev }
            delete next[payload.conversationId]
            return next
          })
        })
        s.on('message:typing', (payload) => {
          setTyping((prev) => ({ ...prev, [payload.conversationId]: payload.name }))
        })
        s.on('message:typing:stop', (payload) => {
          setTyping((prev) => {
            const next = { ...prev }
            delete next[payload.conversationId]
            return next
          })
        })
      }
    }, 400)
    return () => {
      window.clearInterval(timer)
      if (socket) {
        socket.off('message:new')
        socket.off('message:typing')
        socket.off('message:typing:stop')
      }
    }
  }, [activeId])

  const filtered = React.useMemo(() => {
    const list = items ?? []
    const term = query.trim().toLowerCase()
    const searched = term
      ? list.filter(
          (c) =>
            c.title.toLowerCase().includes(term) ||
            (c.lastMessagePreview ?? '').toLowerCase().includes(term),
        )
      : list
    return [...searched].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
      return (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? '')
    })
  }, [items, query])

  const totalUnread = (items ?? []).reduce((sum, c) => sum + c.unreadCount, 0)

  const mobileChat = pathname?.startsWith('/app/chat/')
  return (
    <div className={cn('flex h-full min-h-0 flex-col', mobileChat ? 'hidden lg:flex' : 'flex')}>
      <header className="flex h-[59px] shrink-0 items-center justify-between gap-2 bg-[var(--surface)] px-4 dark:bg-[#111b21]">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-[16px] font-medium text-[var(--text)]">Chats</h1>
          {totalUnread > 0 ? (
            <span className="grid h-[20px] min-w-[20px] place-items-center rounded-full bg-[var(--unread)] px-1.5 text-[11px] font-semibold text-white">
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          ) : null}
          {!connected ? <span className="text-[11px] text-[var(--warning)]">offline</span> : null}
        </div>
        <div className="flex items-center gap-1 text-[var(--text-secondary)]">
          <DropdownMenu
            label="New"
            items={[
              {
                label: 'New chat',
                icon: <MessageSquarePlus className="h-4 w-4" />,
                onSelect: () => router.push('/app/chats/new'),
              },
              { label: 'New group', icon: <Users className="h-4 w-4" />, onSelect: () => router.push('/app/groups/new') },
              {
                label: 'Archived chats',
                icon: <Archive className="h-4 w-4" />,
                onSelect: () => router.push('/app/chats/archived'),
              },
              {
                label: 'Starred messages',
                icon: <Star className="h-4 w-4" />,
                onSelect: () => router.push('/app/messages/starred'),
              },
            ]}
            trigger={
              <button
                aria-label="New chat"
                className="grid h-10 w-10 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] dark:hover:bg-[#202c33]"
              >
                <MessageSquarePlus className="h-[21px] w-[21px]" />
              </button>
            }
          />
        </div>
      </header>

      <div className="shrink-0 bg-[var(--surface)] px-3 pb-2 pt-1 dark:bg-[#111b21]">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={filter === 'unread' ? 'Search unread chats' : 'Search or start a new chat'}
        />
      </div>

      <div
        className="flex shrink-0 gap-2 overflow-x-auto no-scrollbar bg-[var(--surface)] px-3 pb-2.5 dark:bg-[#111b21]"
        role="tablist"
        aria-label="Chat filters"
      >
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              'shrink-0 rounded-full px-3 py-[5px] text-[13px] transition-colors',
              filter === f.key
                ? 'bg-[var(--primary-soft)] text-[var(--primary)] dark:bg-[#103529] dark:text-[#00a884]'
                : 'bg-[var(--divider)] text-[var(--text-secondary)] hover:bg-[var(--border)] dark:bg-[#202c33] dark:hover:bg-[#2a3942]',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-3">
        {items === null ? <ListSkeleton rows={9} /> : null}

        {error ? (
          <p className="px-4 py-3 text-[12.5px] text-[var(--error)]" role="alert">
            {error}{' '}
            <button onClick={() => void load()} className="underline">
              retry
            </button>
          </p>
        ) : null}

        {items && filtered.length === 0 ? (
          <EmptyState
            icon={<MessageSquarePlus className="h-6 w-6" />}
            title={query ? 'No chats match your search' : filter === 'archived' ? 'Nothing archived yet' : 'No chats yet'}
            description={
              query
                ? 'Try a different name or message preview.'
                : 'Start a conversation with a contact or create a group.'
            }
            action={
              <Link
                href="/app/chats/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)] px-3.5 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]"
              >
                <Plus className="h-4 w-4" /> Start a chat
              </Link>
            }
          />
        ) : null}

        <ul className="bg-[var(--surface)]" aria-label="Conversations">
          {filtered.map((c) => {
            const active = c.id === activeId
            const typingName = typing[c.id]
            return (
              <li key={c.id}>
                <Link
                  href={`/app/chat/${c.id}`}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 px-3 transition-colors',
                    active
                      ? 'bg-[var(--divider)] dark:bg-[#2a3942]'
                      : 'hover:bg-[var(--divider)] dark:hover:bg-[#202c33]',
                  )}
                  style={{ paddingTop: 'var(--row-pad, 0.625rem)', paddingBottom: 'var(--row-pad, 0.625rem)' }}
                >
                  <Avatar
                    name={c.title}
                    src={c.avatarUrl}
                    size="md"
                    presence={c.type === 'direct' ? (c.presence ?? 'offline') : undefined}
                  />
                  <div className="min-w-0 flex-1 border-b border-[var(--divider)] pb-[var(--row-pad,0.625rem)] dark:border-[#222d34]"
                       style={{ marginBottom: 'calc(-1 * var(--row-pad, 0.625rem))' }}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[16px] text-[var(--text)]">{c.title}</span>
                      <span
                        className={cn(
                          'shrink-0 text-[12px] tabular-nums',
                          c.unreadCount ? 'font-medium text-[var(--unread)] dark:text-[#00a884]' : 'text-[var(--text-muted)]',
                        )}
                      >
                        {c.lastMessageAt ? relativeTime(c.lastMessageAt) : ''}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1">
                      {typingName ? (
                        <span className="truncate text-[13.5px] italic text-[var(--primary)] dark:text-[#00a884]">{typingName} is typing…</span>
                      ) : (
                        <span className="flex min-w-0 flex-1 items-center gap-1 text-[13.5px] text-[var(--text-secondary)]">
                          {c.isMuted ? <BellOff className="h-[15px] w-[15px] shrink-0" aria-label="muted" /> : null}
                          <span className="truncate">{c.lastMessagePreview ?? 'No messages yet'}</span>
                        </span>
                      )}
                      <span className="ml-auto flex shrink-0 items-center gap-1">
                        {c.isPinned ? <Pin className="h-[15px] w-[15px] text-[var(--text-muted)]" aria-label="pinned" /> : null}
                        {c.isFavorite ? <Star className="h-[15px] w-[15px] text-[var(--text-muted)]" aria-label="favourite" /> : null}
                        {c.unreadCount ? (
                          <span className="grid h-[20px] min-w-[20px] place-items-center rounded-full bg-[var(--unread)] px-1.5 text-[11px] font-semibold text-white dark:bg-[#00a884] dark:text-[#111b21]">
                            {c.unreadCount > 99 ? '99+' : c.unreadCount}
                          </span>
                        ) : (
                          <CheckCheck className="h-[15px] w-[15px] text-[var(--tick)]" aria-hidden />
                        )}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      {unread > 0 ? <span className="sr-only">{unread} unread messages</span> : null}
    </div>
  )
}
