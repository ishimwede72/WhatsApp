'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, EmptyState, Input, Spinner } from '@/components/ui'
import { api } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'

type Hit = {
  id: string
  content: string | null
  conversationId: string
  conversationTitle: string | null
  senderName: string | null
  createdAt: string
}

export function MessageSearchPanel({ initialQuery }: { initialQuery: string }) {
  const [q, setQ] = useState(initialQuery)
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [pending, setPending] = useState(false)

  const run = useCallback(async (term: string) => {
    if (!term.trim()) return
    setPending(true)
    try {
      const res = await api.get<Hit[]>(`/api/search/messages?q=${encodeURIComponent(term)}`)
      setHits(res.data)
    } finally {
      setPending(false)
    }
  }, [])

  useEffect(() => {
    if (initialQuery) void run(initialQuery)
  }, [initialQuery, run])

  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void run(q)
        }}
      >
        <Input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search message text" aria-label="Search message text" />
        <Button type="submit" loading={pending} disabled={!q.trim()}>Search</Button>
      </form>
      {pending ? <Spinner label="Searching" /> : null}
      {!pending && hits && hits.length === 0 ? <EmptyState title="No messages" description={`No message contains “${q}”.`} /> : null}
      {hits && hits.length > 0 ? (
        <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          {hits.map((hit) => (
            <li key={hit.id} className="px-4 py-2.5">
              <Link href={`/app/messages/${hit.id}`} className="block text-[13.5px]">{hit.content ?? 'Attachment'}</Link>
              <p className="text-[11.5px] text-[var(--muted)]">
                {hit.senderName ?? 'Unknown'} in {hit.conversationTitle ?? 'conversation'} · {formatDateTime(hit.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
