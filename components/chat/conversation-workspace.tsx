'use client'
import * as React from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  FileText,
  Info,
  MoreVertical,
  Paperclip,
  Phone,
  Pin,
  Search,
  Send,
  Smile,
  Trash2,
  Video,
  X,
} from 'lucide-react'
import { api, ApiClientError } from '@/lib/api/client'
import { getSocket } from '@/lib/socket-client'
import { cn } from '@/lib/utils/cn'
import { clockTime, dayLabel } from '@/lib/utils/time'
import { formatBytes } from '@/lib/utils/format'
import { Avatar, DropdownMenu, IconButton, toast } from '@/components/ui'
import { UploadButton } from '@/components/chat/upload-button'

export type Message = {
  id: string
  conversationId: string
  sender: { id: string; name: string; avatarUrl: string | null } | null
  type: string
  content: string | null
  metadata: Record<string, unknown>
  replyTo: { id: string; content: string | null; senderName: string | null } | null
  attachments: { id: string; url: string; kind: string; name: string; mimeType: string; size: number }[]
  reactions: { emoji: string; count: number; reacted: boolean }[]
  deliveredCount: number
  readCount: number
  editedAt: string | null
  deleted: boolean
  isPinned: boolean
  isStarred: boolean
  createdAt: string
  clientNonce: string | null
}

type Pending = Message & { pending?: boolean; failed?: boolean }

const QUICK_EMOJI = ['👍', '❤️', '😂', '😮', '😢', '🙏']

export function ConversationWorkspace({
  conversationId,
  currentUserId,
  initialMessages,
  initialCursor,
  title,
  subtitle,
  avatarUrl,
  isGroup,
  presence,
  pinned,
}: {
  conversationId: string
  currentUserId: string
  initialMessages: Message[]
  initialCursor: string | null
  title: string
  subtitle: string
  avatarUrl: string | null
  isGroup: boolean
  presence?: 'online' | 'away' | 'offline' | null
  pinned?: Message | null
}) {
  const router = useRouter()
  const [messages, setMessages] = React.useState<Pending[]>(initialMessages)
  const [cursor, setCursor] = React.useState(initialCursor)
  const [loadingOlder, setLoadingOlder] = React.useState(false)
  const [draft, setDraft] = React.useState('')
  const [replyTo, setReplyTo] = React.useState<Message | null>(null)
  const [typingUser, setTypingUser] = React.useState<string | null>(null)
  const [connected, setConnected] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [showPinned, setShowPinned] = React.useState(Boolean(pinned))
  const bottomRef = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const typingSent = React.useRef(0)

  const scrollToBottom = React.useCallback((behavior: ScrollBehavior = 'auto') => {
    bottomRef.current?.scrollIntoView({ behavior, block: 'end' })
  }, [])

  React.useEffect(() => {
    scrollToBottom()
  }, [scrollToBottom])

  /* ---------------------------------------------------------------- socket */
  React.useEffect(() => {
    let mounted = true
    let socket: Awaited<ReturnType<typeof getSocket>> | null = null

    async function setup() {
      socket = await getSocket()
      if (!mounted || !socket) return
      setConnected(socket.connected)
      socket.emit('conversation:subscribe', { conversationId })
      socket.on('connect', () => {
        setConnected(true)
        socket!.emit('conversation:subscribe', { conversationId })
      })
      socket.on('disconnect', () => setConnected(false))

      socket.on('message:new', ({ message, conversationId: cid }) => {
        if (cid !== conversationId) return
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev
          const withoutTemp = prev.filter(
            (m) => !(m.pending && m.clientNonce && m.clientNonce === message.clientNonce),
          )
          return [...withoutTemp, message]
        })
        setTypingUser(null)
        if (message.sender?.id !== currentUserId) {
          socket!.emit('message:read', { conversationId, messageIds: [message.id] })
          socket!.emit('message:delivered', { conversationId, messageIds: [message.id] })
        }
        requestAnimationFrame(() => scrollToBottom('smooth'))
      })

      socket.on('message:edited', ({ message, conversationId: cid }) => {
        if (cid !== conversationId) return
        setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)))
      })

      socket.on('message:deleted', ({ messageId, conversationId: cid }) => {
        if (cid !== conversationId) return
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, deleted: true, content: null, attachments: [] } : m)),
        )
      })

      socket.on('message:reacted', ({ messageId, emoji, userId, action, conversationId: cid }) => {
        if (cid !== conversationId) return
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== messageId) return m
            const existing = m.reactions.find((r) => r.emoji === emoji)
            let reactions = [...m.reactions]
            if (action === 'add') {
              if (existing) {
                reactions = reactions.map((r) =>
                  r.emoji === emoji
                    ? { ...r, count: r.count + (userId === currentUserId && r.reacted ? 0 : 1), reacted: userId === currentUserId ? true : r.reacted }
                    : r,
                )
              } else reactions = [...reactions, { emoji, count: 1, reacted: userId === currentUserId }]
            } else if (existing) {
              reactions = reactions
                .map((r) =>
                  r.emoji === emoji
                    ? { ...r, count: Math.max(0, r.count - 1), reacted: userId === currentUserId ? false : r.reacted }
                    : r,
                )
                .filter((r) => r.count > 0)
            }
            return { ...m, reactions }
          }),
        )
      })

      socket.on('message:read', ({ messageIds }) => {
        setMessages((prev) =>
          prev.map((m) => (messageIds.includes(m.id) ? { ...m, readCount: Math.max(m.readCount, 1) } : m)),
        )
      })

      socket.on('message:delivered', ({ messageIds }) => {
        setMessages((prev) =>
          prev.map((m) => (messageIds.includes(m.id) ? { ...m, deliveredCount: Math.max(m.deliveredCount, 1) } : m)),
        )
      })

      socket.on('message:typing', ({ conversationId: cid, name, userId }) => {
        if (cid !== conversationId || userId === currentUserId) return
        setTypingUser(name)
      })
      socket.on('message:typing:stop', ({ conversationId: cid }) => {
        if (cid !== conversationId) return
        setTypingUser(null)
      })
    }
    void setup()

    return () => {
      mounted = false
      if (socket) {
        socket.emit('conversation:unsubscribe', { conversationId })
        socket.off('message:new')
        socket.off('message:edited')
        socket.off('message:deleted')
        socket.off('message:reacted')
        socket.off('message:read')
        socket.off('message:delivered')
        socket.off('message:typing')
        socket.off('message:typing:stop')
        socket.off('connect')
        socket.off('disconnect')
      }
    }
  }, [conversationId, currentUserId, scrollToBottom])

  /* Mark visible incoming messages as read when the workspace opens. */
  React.useEffect(() => {
    const unread = initialMessages.filter((m) => m.sender?.id !== currentUserId).map((m) => m.id)
    if (!unread.length) return
    getSocket()
      .then((socket) => socket.emit('message:read', { conversationId, messageIds: unread }))
      .catch(() => undefined)
  }, [conversationId, currentUserId, initialMessages])

  async function loadOlder() {
    if (!cursor || loadingOlder) return
    setLoadingOlder(true)
    const node = listRef.current
    const previousHeight = node?.scrollHeight ?? 0
    try {
      const { data, meta } = await api.get<Message[]>(
        `/api/messages?conversationId=${conversationId}&before=${encodeURIComponent(cursor)}&limit=40`,
      )
      setMessages((prev) => [...data, ...prev])
      setCursor((meta?.nextCursor as string | null) ?? null)
      requestAnimationFrame(() => {
        if (node) node.scrollTop = node.scrollHeight - previousHeight
      })
    } catch (error) {
      toast((error as Error).message, 'error')
    } finally {
      setLoadingOlder(false)
    }
  }

  function notifyTyping() {
    const now = Date.now()
    if (now - typingSent.current < 1500) return
    typingSent.current = now
    getSocket()
      .then((socket) => socket.emit('message:typing', { conversationId }))
      .catch(() => undefined)
  }

  async function send(contentOverride?: string) {
    const content = (contentOverride ?? draft).trim()
    if (!content) return
    const nonce = crypto.randomUUID()
    const optimistic: Pending = {
      id: `temp-${nonce}`,
      conversationId,
      sender: { id: currentUserId, name: 'You', avatarUrl: null },
      type: 'text',
      content,
      metadata: {},
      replyTo: replyTo ? { id: replyTo.id, content: replyTo.content, senderName: replyTo.sender?.name ?? null } : null,
      attachments: [],
      reactions: [],
      deliveredCount: 0,
      readCount: 0,
      editedAt: null,
      deleted: false,
      isPinned: false,
      isStarred: false,
      createdAt: new Date().toISOString(),
      clientNonce: nonce,
      pending: true,
    }
    setMessages((prev) => [...prev, optimistic])
    setDraft('')
    const repliedTo = replyTo
    setReplyTo(null)
    scrollToBottom('smooth')

    const sendViaHttp = async () => {
      const { data } = await api.post<Message>('/api/messages', {
        conversationId,
        content,
        type: 'text',
        clientNonce: nonce,
        replyToId: repliedTo?.id,
      })
      setMessages((prev) => prev.map((m) => (m.clientNonce === nonce ? data : m)))
    }

    try {
      const socket = await getSocket()
      const acked = await new Promise<{ ok: boolean; message?: Message; error?: string }>((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: 'timeout' }), 6000)
        socket.emit('message:send', { conversationId, content, type: 'text', clientNonce: nonce, replyToId: repliedTo?.id }, (res) => {
          clearTimeout(timer)
          resolve(res ?? { ok: false })
        })
      })
      if (acked.ok && acked.message) {
        setMessages((prev) => prev.map((m) => (m.clientNonce === nonce ? acked.message! : m)))
      } else if (acked.error === 'timeout') {
        await sendViaHttp()
      } else {
        throw new Error(acked.error ?? 'Message failed')
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        setMessages((prev) => prev.map((m) => (m.clientNonce === nonce ? { ...m, pending: false, failed: true } : m)))
        toast(error.message, 'error')
      } else {
        // Socket unavailable: fall back to REST so the message is still persisted.
        try {
          await sendViaHttp()
        } catch (fallbackError) {
          setMessages((prev) => prev.map((m) => (m.clientNonce === nonce ? { ...m, pending: false, failed: true } : m)))
          toast((fallbackError as Error).message, 'error')
        }
      }
    }
  }

  async function react(messageId: string, emoji: string) {
    try {
      await api.post(`/api/messages/${messageId}/react`, { emoji })
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m
          const existing = m.reactions.find((r) => r.emoji === emoji)
          if (existing?.reacted) {
            return {
              ...m,
              reactions: m.reactions
                .map((r) => (r.emoji === emoji ? { ...r, count: r.count - 1, reacted: false } : r))
                .filter((r) => r.count > 0),
            }
          }
          return {
            ...m,
            reactions: existing
              ? m.reactions.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1, reacted: true } : r))
              : [...m.reactions, { emoji, count: 1, reacted: true }],
          }
        }),
      )
    } catch (error) {
      toast((error as Error).message, 'error')
    }
  }

  async function deleteMessage(messageId: string, forEveryone: boolean) {
    try {
      await api.del(`/api/messages/${messageId}/delete?scope=${forEveryone ? 'all' : 'me'}`)
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, deleted: true, content: null, attachments: [] } : m)),
      )
      toast(forEveryone ? 'Deleted for everyone' : 'Deleted for you', 'success')
    } catch (error) {
      toast((error as Error).message, 'error')
    }
  }

  async function editMessage(messageId: string, current: string) {
    const next = window.prompt('Edit message', current)
    if (!next || next.trim() === current) return
    try {
      const { data } = await api.patch<Message>(`/api/messages/${messageId}/edit`, { content: next.trim() })
      setMessages((prev) => prev.map((m) => (m.id === messageId ? data : m)))
    } catch (error) {
      toast((error as Error).message, 'error')
    }
  }

  async function togglePin(messageId: string, isPinned: boolean) {
    try {
      if (isPinned) await api.del(`/api/messages/${messageId}/pin`)
      else await api.post(`/api/messages/${messageId}/pin`)
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, isPinned: !isPinned } : m)))
      toast(isPinned ? 'Unpinned' : 'Pinned', 'success')
    } catch (error) {
      toast((error as Error).message, 'error')
    }
  }

  async function toggleStar(messageId: string, isStarred: boolean) {
    try {
      if (isStarred) await api.del(`/api/messages/${messageId}/star`)
      else await api.post(`/api/messages/${messageId}/star`)
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, isStarred: !isStarred } : m)))
    } catch (error) {
      toast((error as Error).message, 'error')
    }
  }

  const visible = searchTerm
    ? messages.filter((m) => (m.content ?? '').toLowerCase().includes(searchTerm.toLowerCase()))
    : messages

  const pinnedMessages = messages.filter((m) => m.isPinned && !m.deleted)
  const bannerMessage = pinnedMessages[pinnedMessages.length - 1] ?? null

  const grouped = React.useMemo(() => {
    const out: { label: string; items: Pending[] }[] = []
    for (const message of visible) {
      const label = dayLabel(message.createdAt)
      const last = out[out.length - 1]
      if (last && last.label === label) last.items.push(message)
      else out.push({ label, items: [message] })
    }
    return out
  }, [visible])

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* ------------------------------------------------------------ header */}
      <header className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2">
        <Link
          href="/app/chats"
          aria-label="Back to chats"
          className="grid h-9 w-9 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] lg:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Link href={`/app/chat/${conversationId}/info`} className="flex min-w-0 flex-1 items-center gap-2.5">
          <Avatar name={title} src={avatarUrl} size="sm" presence={presence ?? undefined} />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 truncate text-[14.5px] font-semibold text-[var(--text)]">
              {title}
              {isGroup ? <Users2 /> : null}
            </span>
            <span className="block truncate text-[11.5px] text-[var(--text-secondary)]">
              {typingUser ? <span className="text-[var(--primary)]">{typingUser} is typing…</span> : subtitle}
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-0.5">
          <IconButton
            label="Search in chat"
            size="icon-sm"
            onClick={() => setSearchOpen((v) => !v)}
            aria-pressed={searchOpen}
          >
            <Search className="h-[18px] w-[18px]" />
          </IconButton>
          <Link
            href={`/app/calls/new?conversationId=${conversationId}&type=voice`}
            aria-label="Voice call"
            className="grid h-8 w-8 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)]"
          >
            <Phone className="h-[18px] w-[18px]" />
          </Link>
          <Link
            href={`/app/calls/new?conversationId=${conversationId}&type=video`}
            aria-label="Video call"
            className="grid h-8 w-8 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)]"
          >
            <Video className="h-[18px] w-[18px]" />
          </Link>
          <DropdownMenu
            label="Conversation options"
            items={[
              { label: 'Chat info', icon: <Info className="h-4 w-4" />, onSelect: () => router.push(`/app/chat/${conversationId}/info`) },
              { label: 'Shared media', icon: <Paperclip className="h-4 w-4" />, onSelect: () => router.push(`/app/chat/${conversationId}/media`) },
              { label: 'Starred messages', icon: <Check className="h-4 w-4" />, onSelect: () => router.push(`/app/chat/${conversationId}/starred`) },
              { label: 'Pinned messages', icon: <Pin className="h-4 w-4" />, onSelect: () => router.push(`/app/chat/${conversationId}/pinned`) },
              { label: 'Chat settings', icon: <X className="h-4 w-4" />, onSelect: () => router.push(`/app/chat/${conversationId}/settings`) },
              { label: 'Theme', icon: <Smile className="h-4 w-4" />, onSelect: () => router.push(`/app/chat/${conversationId}/theme`) },
              { label: '', separator: true },
              {
                label: 'Archive chat',
                icon: <CheckCheck className="h-4 w-4" />,
                onSelect: async () => {
                  await api.post(`/api/conversations/${conversationId}/archive`)
                  window.dispatchEvent(new Event('oryx:conversations-changed'))
                  toast('Chat archived', 'success')
                  router.push('/app/chats')
                },
              },
              {
                label: 'Delete chat for me',
                icon: <Trash2 className="h-4 w-4" />,
                danger: true,
                onSelect: async () => {
                  if (!window.confirm('Remove this chat from your list? The other participant keeps their history.')) return
                  try {
                    await api.del(`/api/conversations/${conversationId}/participants`, { userId: currentUserId })
                    window.dispatchEvent(new Event('oryx:conversations-changed'))
                    router.push('/app/chats')
                  } catch (error) {
                    toast((error as Error).message, 'error')
                  }
                },
              },
            ]}
            trigger={
              <button
                aria-label="More conversation actions"
                className="grid h-8 w-8 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)]"
              >
                <MoreVertical className="h-[18px] w-[18px]" />
              </button>
            }
          />
        </div>
      </header>

      {searchOpen ? (
        <div className="flex items-center gap-2 border-b border-[var(--divider)] bg-[var(--surface)] px-3 py-2">
          <Search className="h-4 w-4 text-[var(--muted)]" aria-hidden />
          <input
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter loaded messages…"
            aria-label="Filter loaded messages"
            className="h-8 flex-1 bg-transparent text-[13px] outline-none"
          />
          <button onClick={() => setSearchTerm('')} className="text-[12px] text-[var(--primary)]">
            Clear
          </button>
          <span className="text-[11px] text-[var(--muted)]">
            {searchTerm ? `${visible.length} match${visible.length === 1 ? '' : 'es'}` : ''}
          </span>
        </div>
      ) : null}

      {bannerMessage && showPinned ? (
        <div className="flex items-start gap-2 border-b border-[var(--divider)] bg-[var(--primary-soft)]/60 px-3 py-2">
          <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary)]" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--primary)]">Pinned message</p>
            <p className="truncate text-[12.5px] text-[var(--text-secondary)]">{bannerMessage.content ?? 'Attachment'}</p>
          </div>
          <Link href={`/app/chat/${conversationId}/pinned`} className="text-[11.5px] font-medium text-[var(--primary)]">
            See all
          </Link>
          <button onClick={() => setShowPinned(false)} aria-label="Hide pinned banner" className="text-[var(--muted)]">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* --------------------------------------------------------- messages */}
      <div ref={listRef} className="chat-canvas min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-5" aria-live="polite">
        {cursor ? (
          <div className="mb-3 text-center">
            <button
              onClick={loadOlder}
              disabled={loadingOlder}
              className="rounded-full bg-[var(--surface)] px-3 py-1 text-[11.5px] font-medium text-[var(--text-secondary)] shadow-e2 disabled:opacity-60"
            >
              {loadingOlder ? 'Loading…' : 'Load earlier messages'}
            </button>
          </div>
        ) : null}

        {visible.length === 0 ? (
          <div className="mx-auto mt-10 max-w-sm rounded-[var(--radius-lg)] bg-[var(--surface)]/90 p-5 text-center shadow-e2">
            <p className="text-[13.5px] font-semibold">No messages yet</p>
            <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
              Say hello — messages are stored in PostgreSQL and delivered in real time.
            </p>
          </div>
        ) : null}

        {grouped.map((group) => (
          <section key={group.label} className="mb-3">
            <div className="sticky top-0 z-[1] mb-2 flex justify-center">
              <span className="rounded-full bg-[var(--surface)]/95 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] shadow-e1">
                {group.label}
              </span>
            </div>
            <ul className="space-y-1">
              {group.items.map((message) => (
                <MessageRow
                  key={message.id}
                  message={message}
                  mine={message.sender?.id === currentUserId}
                  showSender={isGroup}
                  onReply={() => setReplyTo(message)}
                  onReact={(emoji) => react(message.id, emoji)}
                  onDelete={(everyone) => deleteMessage(message.id, everyone)}
                  onEdit={() => editMessage(message.id, message.content ?? '')}
                  onPin={() => togglePin(message.id, message.isPinned)}
                  onStar={() => toggleStar(message.id, message.isStarred)}
                  canEdit={message.sender?.id === currentUserId && message.type === 'text'}
                />
              ))}
            </ul>
          </section>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* ---------------------------------------------------------- composer */}
      <div className="border-t border-[var(--border)] bg-[var(--surface)] px-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-4">
        {replyTo ? (
          <div className="mb-2 flex items-start gap-2 rounded-[var(--radius-md)] border-l-2 border-[var(--primary)] bg-[var(--divider)] px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-[var(--primary)]">
                Replying to {replyTo.sender?.name ?? 'message'}
              </p>
              <p className="truncate text-[12px] text-[var(--text-secondary)]">{replyTo.content ?? 'Attachment'}</p>
            </div>
            <button onClick={() => setReplyTo(null)} aria-label="Cancel reply">
              <X className="h-4 w-4 text-[var(--muted)]" />
            </button>
          </div>
        ) : null}

        <div className="flex items-end gap-1.5">
          <UploadButton
            conversationId={conversationId}
            onSent={(message) => {
              setMessages((prev) => [...prev, message])
              requestAnimationFrame(() => scrollToBottom('smooth'))
            }}
          />
          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              notifyTyping()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void send()
              }
              if (e.key === 'Escape') setReplyTo(null)
            }}
            rows={1}
            placeholder={connected ? 'Type a message' : 'Reconnecting… messages will send when back online'}
            aria-label="Message"
            className="max-h-32 min-h-10 flex-1 resize-none rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--chat-bg)] px-3.5 py-2.5 text-[14px] leading-snug outline-none focus:border-[var(--primary)]"
          />
          <div className="hidden items-center sm:flex">
            {QUICK_EMOJI.slice(0, 3).map((emoji) => (
              <button
                key={emoji}
                onClick={() => setDraft((d) => d + emoji)}
                aria-label={`Insert ${emoji}`}
                className="grid h-9 w-9 place-items-center rounded-full text-[16px] hover:bg-[var(--divider)]"
              >
                {emoji}
              </button>
            ))}
          </div>
          <button
            onClick={() => void send()}
            disabled={!draft.trim()}
            aria-label="Send message"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[var(--primary-contrast)] transition-opacity disabled:opacity-40"
          >
            <Send className="h-[18px] w-[18px]" />
          </button>
        </div>
        <p className="mt-1 px-1 text-[10.5px] text-[var(--muted)]">
          Enter to send · Shift+Enter for a new line · <kbd className="rounded bg-[var(--divider)] px-1">Esc</kbd> cancels reply
        </p>
      </div>
    </div>
  )
}

function Users2() {
  return (
    <span className="rounded bg-[var(--divider)] px-1 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
      group
    </span>
  )
}

function MessageRow({
  message,
  mine,
  showSender,
  onReply,
  onReact,
  onDelete,
  onEdit,
  onPin,
  onStar,
  canEdit,
}: {
  message: Pending
  mine: boolean
  showSender: boolean
  onReply: () => void
  onReact: (emoji: string) => void
  onDelete: (forEveryone: boolean) => void
  onEdit: () => void
  onPin: () => void
  onStar: () => void
  canEdit: boolean
}) {
  const [hovered, setHovered] = React.useState(false)
  const [showReactions, setShowReactions] = React.useState(false)
  const system = message.type === 'system'

  if (system) {
    return (
      <li className="flex justify-center py-1">
        <span className="rounded-full bg-[var(--surface)]/85 px-3 py-1 text-[11.5px] text-[var(--text-secondary)] shadow-e1">
          {message.content}
        </span>
      </li>
    )
  }

  return (
    <li
      className={cn('group flex gap-2', mine ? 'justify-end' : 'justify-start')}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false)
        setShowReactions(false)
      }}
    >
      {!mine && showSender ? (
        <Avatar name={message.sender?.name ?? '?'} src={message.sender?.avatarUrl} size="xs" className="mt-auto" />
      ) : null}

      <div className={cn('relative max-w-[min(78%,560px)]', mine ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'rounded-[var(--radius-lg)] px-3 py-2 shadow-e2',
            mine ? 'rounded-br-[5px] bg-[var(--bubble-out)]' : 'rounded-bl-[5px] bg-[var(--bubble-in)]',
            message.failed && 'ring-1 ring-[var(--error)]',
          )}
        >
          {!mine && showSender ? (
            <p className="mb-0.5 text-[11.5px] font-semibold text-[var(--primary)]">{message.sender?.name}</p>
          ) : null}

          {message.replyTo ? (
            <div className="mb-1.5 rounded-[var(--radius-sm)] border-l-2 border-[var(--primary)] bg-black/5 px-2 py-1 dark:bg-white/5">
              <p className="text-[10.5px] font-semibold text-[var(--primary)]">{message.replyTo.senderName}</p>
              <p className="truncate text-[11.5px] text-[var(--text-secondary)]">{message.replyTo.content ?? 'Attachment'}</p>
            </div>
          ) : null}

          {message.attachments.length ? (
            <div className="mb-1 space-y-1.5">
              {message.attachments.map((att) =>
                att.kind === 'image' ? (
                  <a key={att.id} href={`/app/media/viewer/${att.id}`} className="block" aria-label={att.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={att.url} alt={att.name} className="max-h-72 w-full rounded-[var(--radius-sm)] object-cover" />
                  </a>
                ) : att.kind === 'video' ? (
                  <video key={att.id} src={att.url} controls className="max-h-72 w-full rounded-[var(--radius-sm)]" />
                ) : att.kind === 'audio' || att.kind === 'voice' ? (
                  <audio key={att.id} src={att.url} controls className="w-full" />
                ) : (
                  <a
                    key={att.id}
                    href={`/api/media/${att.id}/download`}
                    className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-black/5 px-2 py-1.5 dark:bg-white/5"
                  >
                    <FileText className="h-4 w-4 text-[var(--primary)]" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium">{att.name}</span>
                      <span className="block text-[10.5px] text-[var(--muted)]">{formatBytes(att.size)}</span>
                    </span>
                  </a>
                ),
              )}
            </div>
          ) : null}

          {message.deleted ? (
            <p className="text-[12.5px] italic text-[var(--muted)]">This message was deleted</p>
          ) : message.content ? (
            <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-[var(--text)]">
              {message.content}
            </p>
          ) : null}

          <div className={cn('mt-0.5 flex items-center gap-1', mine ? 'justify-end' : 'justify-start')}>
            {message.editedAt ? <span className="text-[10px] italic text-[var(--muted)]">edited</span> : null}
            <time className="text-[10px] tabular-nums text-[var(--muted)]" dateTime={message.createdAt}>
              {clockTime(message.createdAt)}
            </time>
            {mine ? (
              message.pending ? (
                <span className="text-[10px] text-[var(--muted)]">sending…</span>
              ) : message.failed ? (
                <span className="text-[10px] font-medium text-[var(--error)]">failed</span>
              ) : message.readCount > 0 ? (
                <CheckCheck className="h-3.5 w-3.5 text-[var(--info)]" aria-label="read" />
              ) : message.deliveredCount > 0 ? (
                <CheckCheck className="h-3.5 w-3.5 text-[var(--muted)]" aria-label="delivered" />
              ) : (
                <Check className="h-3.5 w-3.5 text-[var(--muted)]" aria-label="sent" />
              )
            ) : null}
            {message.isPinned ? <Pin className="h-3 w-3 text-[var(--primary)]" aria-label="pinned" /> : null}
            {message.isStarred ? <span className="text-[10px] text-[var(--accent)]">★</span> : null}
          </div>
        </div>

        {message.reactions.length ? (
          <div className={cn('mt-1 flex flex-wrap gap-1', mine ? 'justify-end' : 'justify-start')}>
            {message.reactions.map((r) => (
              <button
                key={r.emoji}
                onClick={() => onReact(r.emoji)}
                aria-pressed={r.reacted}
                aria-label={`${r.emoji} ${r.count}`}
                className={cn(
                  'flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] shadow-e1',
                  r.reacted
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]',
                )}
              >
                <span aria-hidden>{r.emoji}</span>
                {r.count}
              </button>
            ))}
          </div>
        ) : null}

        {/* hover actions */}
        {hovered ? (
          <div
            className={cn(
              'absolute -top-3 z-10 flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-1 py-0.5 shadow-e2',
              mine ? 'right-1' : 'left-1',
            )}
          >
            <button
              onClick={() => setShowReactions((v) => !v)}
              aria-label="Add reaction"
              className="grid h-6 w-6 place-items-center rounded-full text-[12px] hover:bg-[var(--divider)]"
            >
              <Smile className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onReply}
              aria-label="Reply"
              className="grid h-6 w-6 place-items-center rounded-full text-[11px] hover:bg-[var(--divider)]"
            >
              ↩
            </button>
            <button
              onClick={onStar}
              aria-label={message.isStarred ? 'Unstar' : 'Star'}
              className="grid h-6 w-6 place-items-center rounded-full text-[11px] hover:bg-[var(--divider)]"
            >
              ★
            </button>
            <DropdownMenu
              label="Message actions"
              items={[
                ...(canEdit && !message.deleted ? [{ label: 'Edit', onSelect: onEdit }] : []),
                { label: message.isPinned ? 'Unpin' : 'Pin', onSelect: onPin },
                { label: 'Copy text', icon: <Copy className="h-4 w-4" />, onSelect: () => navigator.clipboard?.writeText(message.content ?? '') },
                { label: '', separator: true },
                { label: 'Delete for me', danger: true, onSelect: () => onDelete(false) },
                ...(mine ? [{ label: 'Delete for everyone', danger: true, onSelect: () => onDelete(true) }] : []),
              ]}
              trigger={
                <button aria-label="Message menu" className="grid h-6 w-6 place-items-center rounded-full hover:bg-[var(--divider)]">
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              }
            />
          </div>
        ) : null}

        {showReactions ? (
          <div
            className={cn(
              'absolute -top-11 z-20 flex gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1 shadow-e3 animate-pop',
              mine ? 'right-0' : 'left-0',
            )}
            role="group"
            aria-label="Quick reactions"
          >
            {QUICK_EMOJI.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  onReact(emoji)
                  setShowReactions(false)
                }}
                className="text-[18px] transition-transform hover:scale-110"
                aria-label={`React ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </li>
  )
}
