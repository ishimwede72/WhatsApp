'use client'

import { useState } from 'react'
import { toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { cn } from '@/lib/utils/cn'

export function CommunityPollList({
  communityId,
  polls,
}: {
  communityId: string
  polls: { id: string; question: string; options: string[]; myVote: number | null; votes: { index: number; count: number }[] }[]
}) {
  const [state, setState] = useState(polls)

  async function vote(pollId: string, index: number) {
    try {
      await api.post(`/api/communities/${communityId}/polls/${pollId}/vote`, { optionIndex: index })
      setState((prev) => prev.map((poll) => (poll.id === pollId ? { ...poll, myVote: index } : poll)))
      toast('Vote recorded', 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  if (state.length === 0) {
    return <p className="text-[13px] text-[var(--text-secondary)]">No community polls yet.</p>
  }

  return (
    <ul className="space-y-3">
      {state.map((poll) => {
        const total = poll.votes.reduce((sum, v) => sum + v.count, 0)
        return (
          <li key={poll.id} className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[14px] font-semibold">{poll.question}</p>
            <div className="mt-2 space-y-1.5">
              {poll.options.map((option, index) => {
                const count = poll.votes.find((v) => v.index === index)?.count ?? 0
                const pct = total ? Math.round((count / total) * 100) : 0
                return (
                  <button
                    key={option}
                    onClick={() => vote(poll.id, index)}
                    className={cn('relative w-full overflow-hidden rounded-[var(--radius-md)] border px-3 py-2 text-left text-[12.5px]', poll.myVote === index ? 'border-[var(--primary)]' : 'border-[var(--border)]')}
                  >
                    <span className="absolute inset-y-0 left-0 bg-[var(--primary-soft)]" style={{ width: `${pct}%` }} aria-hidden />
                    <span className="relative flex justify-between gap-2"><span>{option}</span><span className="tabular-nums text-[var(--muted)]">{pct}%</span></span>
                  </button>
                )
              })}
            </div>
            <p className="mt-1 text-[11px] text-[var(--muted)]">{total} vote{total === 1 ? '' : 's'}</p>
          </li>
        )
      })}
    </ul>
  )
}
