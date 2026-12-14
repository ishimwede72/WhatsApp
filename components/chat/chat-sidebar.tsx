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
import { Avatar, EmptyState, ListSkeleton, SearchField, Badge } from '@/components/ui'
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
      <header className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
        <div className="flex items-center gap-2">
          <h1 className="text-[18px] font-semibold tracking-tight">Chats</h1>
          {totalUnread > 0 ? <Badge tone="primary">{totalUnread}</Badge> : null}
          {!connected ? <span className="text-[11px] text-[var(--warning)]">offline</span> : null}
        </div>
        <div className="flex items-center gap-1">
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
                aria-label="New chat or group"
                className="grid h-9 w-9 place-items-center rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] hover:bg-[var(--primary-hover)]"
              >
                <Plus className="h-[18px] w-[18px]" />
              </button>
            }
          />
        </div>
      </header>

      <div className="px-3 pb-2">
        <SearchField value={query} onChange={setQuery} placeholder="Search chats" />
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar px-3 pb-2" role="tablist" aria-label="Chat filters">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors',
              filter === f.key
                ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'bg-[var(--divider)] text-[var(--text-secondary)] hover:text-[var(--text)]',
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
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-3.5 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]"
              >
                <Plus className="h-4 w-4" /> Start a chat
              </Link>
            }
          />
        ) : null}

        <ul className="space-y-0.5 px-1.5" aria-label="Conversations">
          {filtered.map((c) => {
            const active = c.id === activeId
            const typingName = typing[c.id]
            return (
              <li key={c.id}>
                <Link
                  href={`/app/chat/${c.id}`}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-[var(--radius-md)] px-2.5 transition-colors',
                    active ? 'bg-[var(--primary-soft)]' : 'hover:bg-[var(--divider)]',
                  )}
                  style={{ paddingTop: 'var(--row-pad, 0.625rem)', paddingBottom: 'var(--row-pad, 0.625rem)' }}
                >
                  <Avatar
                    name={c.title}
                    src={c.avatarUrl}
                    size="md"
                    presence={c.type === 'direct' ? (c.presence ?? 'offline') : undefined}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold text-[var(--text)]">{c.title}</span>
                      <span
                        className={cn(
                          'shrink-0 text-[11px] tabular-nums',
                          c.unreadCount ? 'font-semibold text-[var(--primary)]' : 'text-[var(--muted)]',
                        )}
                      >
                        {c.lastMessageAt ? relativeTime(c.lastMessageAt) : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {typingName ? (
                        <span className="truncate text-[12.5px] italic text-[var(--primary)]">{typingName} is typing…</span>
                      ) : (
                        <span className="flex min-w-0 flex-1 items-center gap-1 text-[12.5px] text-[var(--text-secondary)]">
                          {c.isMuted ? <BellOff className="h-3 w-3 shrink-0" aria-label="muted" /> : null}
                          <span className="truncate">{c.lastMessagePreview ?? 'No messages yet'}</span>
                        </span>
                      )}
                      <span className="ml-auto flex shrink-0 items-center gap-1">
                        {c.isPinned ? <Pin className="h-3 w-3 text-[var(--muted)]" aria-label="pinned" /> : null}
                        {c.isFavorite ? <Star className="h-3 w-3 text-[var(--accent)]" aria-label="favourite" /> : null}
                        {c.unreadCount ? (
                          <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--primary)] px-1 text-[10.5px] font-bold text-[var(--primary-contrast)]">
                            {c.unreadCount > 99 ? '99+' : c.unreadCount}
                          </span>
                        ) : (
                          <CheckCheck className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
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
