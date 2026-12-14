'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { Button, EmptyState, Input, Spinner } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'

type Result = { id: string; content: string | null; createdAt: string; senderName: string | null }

export function ChatSearch({ conversationId }: { conversationId: string }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Result[] | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(event: React.FormEvent) {
    event.preventDefault()
    if (!q.trim()) return
    setPending(true)
    setError(null)
    try {
      const res = await api.get<Result[]>(`/api/search/messages?q=${encodeURIComponent(q)}&conversationId=${conversationId}`)
      setResults(res.data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={run} className="flex gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages in this chat" aria-label="Search messages" />
        <Button type="submit" loading={pending} aria-label="Search">
          <Search className="h-4 w-4" aria-hidden />
        </Button>
      </form>
      {error ? <p className="text-[13px] text-[var(--error)]">{error}</p> : null}
      {pending ? <Spinner label="Searching" /> : null}
      {results && results.length === 0 ? <EmptyState title="No matches" description="Try a shorter or different word." /> : null}
      {results && results.length > 0 ? (
        <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          {results.map((item) => (
            <li key={item.id}>
              <Link href={`/app/messages/${item.id}`} className="block px-4 py-3 hover:bg-[var(--divider)]">
                <p className="text-[13px]">{item.content}</p>
                <p className="text-[11.5px] text-[var(--muted)]">{item.senderName ?? 'Unknown'} · {formatDateTime(item.createdAt)}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
