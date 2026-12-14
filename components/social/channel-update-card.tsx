'use client'

import { useState } from 'react'
import { toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'
import { cn } from '@/lib/utils/cn'

const REACTIONS = ['👍', '❤️', '🔥', '😮', '😢']

export type ChannelUpdate = {
  id: string
  type: string
  content: string | null
  mediaUrl: string | null
  createdAt: string
  authorName: string | null
  reactions: { emoji: string; count: number; reacted: boolean }[]
  poll: { question: string; options: string[]; votes: { index: number; count: number }[] | null; myVote: number | null } | null
}

export function ChannelUpdateCard({ channelId, update }: { channelId: string; update: ChannelUpdate }) {
  const [reactions, setReactions] = useState(update.reactions)
  const [poll, setPoll] = useState(update.poll)
  const [pendingEmoji, setPendingEmoji] = useState<string | null>(null)

  async function react(emoji: string) {
    setPendingEmoji(emoji)
    try {
      const res = await api.post<{ action: 'add' | 'remove' }>(`/api/channels/${channelId}/updates/${update.id}/react`, { emoji })
      setReactions((prev) => {
        const existing = prev.find((r) => r.emoji === emoji)
        if (res.data.action === 'add') {
          return existing
            ? prev.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1, reacted: true } : r))
            : [...prev, { emoji, count: 1, reacted: true }]
        }
        return prev
          .map((r) => (r.emoji === emoji ? { ...r, count: r.count - 1, reacted: false } : r))
          .filter((r) => r.count > 0)
      })
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPendingEmoji(null)
    }
  }

  async function vote(index: number) {
    try {
      await api.post(`/api/channels/${channelId}/updates/${update.id}/vote`, { optionIndex: index })
      setPoll((prev) =>
        prev
          ? {
              ...prev,
              myVote: index,
              votes: (prev.votes ?? [])
                .filter((v) => v.index !== prev.myVote)
                .map((v) => (v.index === index ? { ...v, count: v.count + 1 } : v))
                .concat((prev.votes ?? []).some((v) => v.index === index) ? [] : [{ index, count: 1 }]),
            }
          : prev,
      )
      toast('Vote recorded', 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  const totalVotes = (poll?.votes ?? []).reduce((sum, v) => sum + v.count, 0)

  return (
    <article className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <header className="mb-2 flex items-center justify-between gap-2 text-[11.5px] text-[var(--muted)]">
        <span>{update.authorName ?? 'Channel'}</span>
        <span>{formatDateTime(update.createdAt)}</span>
      </header>
      {update.content ? <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed">{update.content}</p> : null}
      {update.mediaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={update.mediaUrl} alt="" className="mt-2 max-h-80 w-full rounded-[var(--radius-md)] object-cover" loading="lazy" />
      ) : null}
      {poll ? (
        <div className="mt-3 space-y-1.5">
          <p className="text-[13px] font-medium">{poll.question}</p>
          {poll.options.map((option, index) => {
            const count = poll.votes?.find((v) => v.index === index)?.count ?? 0
            const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0
            return (
              <button
                key={option}
                onClick={() => vote(index)}
                className={cn(
                  'relative w-full overflow-hidden rounded-[var(--radius-md)] border px-3 py-2 text-left text-[12.5px]',
                  poll.myVote === index ? 'border-[var(--primary)]' : 'border-[var(--border)]',
                )}
              >
                <span className="absolute inset-y-0 left-0 bg-[var(--primary-soft)]" style={{ width: `${pct}%` }} aria-hidden />
                <span className="relative flex justify-between gap-2">
                  <span>{option}</span>
                  <span className="tabular-nums text-[var(--muted)]">{pct}%</span>
                </span>
              </button>
            )
          })}
          <p className="text-[11px] text-[var(--muted)]">{totalVotes} vote{totalVotes === 1 ? '' : 's'}</p>
        </div>
      ) : null}
      <footer className="mt-3 flex flex-wrap items-center gap-1.5">
        {REACTIONS.map((emoji) => {
          const entry = reactions.find((r) => r.emoji === emoji)
          return (
            <button
              key={emoji}
              onClick={() => react(emoji)}
              disabled={pendingEmoji === emoji}
              aria-pressed={entry?.reacted ?? false}
              className={cn(
                'rounded-full border px-2 py-1 text-[12px] disabled:opacity-50',
                entry?.reacted ? 'border-[var(--primary)] bg-[var(--primary-soft)]' : 'border-[var(--border)]',
              )}
            >
              {emoji}
              {entry ? <span className="ml-1 tabular-nums">{entry.count}</span> : null}
            </button>
          )
        })}
      </footer>
    </article>
  )
}
