'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Avatar, Button, EmptyState, Input, Spinner } from '@/components/ui'
import { api } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'
import type { SearchResults } from '@/lib/services/search'

type Row = { id: string; label: string; hint?: string; href?: string; avatarUrl?: string | null }

const MAP: Record<string, { key: keyof SearchResults; label: string }> = {
  messages: { key: 'messages', label: 'Messages' },
  contacts: { key: 'contacts', label: 'People' },
  groups: { key: 'groups', label: 'Groups' },
  channels: { key: 'channels', label: 'Channels' },
  communities: { key: 'communities', label: 'Communities' },
  media: { key: 'media', label: 'Media' },
  documents: { key: 'media', label: 'Documents' },
}

export function SearchSection({ slug, title, initialQuery }: { slug: string; title: string; initialQuery: string }) {
  const [q, setQ] = useState(initialQuery)
  const [results, setResults] = useState<SearchResults | null>(null)
  const [pending, setPending] = useState(false)

  const run = useCallback(async (term: string) => {
    if (!term.trim()) return
    setPending(true)
    try {
      const res = await api.get<SearchResults>(`/api/search?q=${encodeURIComponent(term)}`)
      setResults(res.data)
    } finally {
      setPending(false)
    }
  }, [])

  useEffect(() => {
    if (initialQuery) void run(initialQuery)
  }, [initialQuery, run])

  if (slug === 'advanced') {
    return (
      <div className="space-y-4 bg-[var(--bg)]">
        <h1 className="text-[17px] font-semibold">{title}</h1>
        <form
          className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <p className="text-[13px] text-[var(--text-secondary)]">
            Advanced filters are executed by the API: <code>GET /api/search/messages?q=&amp;conversationId=&amp;senderId=&amp;from=&amp;to=</code>.
          </p>
          <p className="text-[12.5px] text-[var(--muted)]">
            Use in-chat search for date filters today; the global search box covers text, people, groups, channels and media.
          </p>
          <Link className="inline-flex rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2 text-[13px] font-semibold" href="/app/search">
            Back to search
          </Link>
        </form>
      </div>
    )
  }

  const config = MAP[slug]
  const raw = results && config ? (results[config.key] as unknown[]) : []
  const rows: Row[] = (raw ?? []).map((item) => {
    const record = item as Record<string, unknown>
    if (slug === 'messages') {
      return {
        id: String(record.id),
        label: String(record.content ?? ''),
        hint: `${String(record.senderName ?? 'Unknown')} · ${String(record.conversationTitle ?? '')} · ${formatDateTime(String(record.createdAt))}`,
        href: `/app/messages/${record.id}`,
      }
    }
    if (slug === 'contacts') {
      return { id: String(record.id), label: String(record.name), hint: String(record.about ?? 'No about text'), href: `/app/contact/${record.id}`, avatarUrl: (record.avatarUrl as string | null) ?? null }
    }
    if (slug === 'groups') {
      return { id: String(record.id), label: String(record.name), hint: `${String(record.memberCount)} members`, href: `/app/groups/${record.id}` }
    }
    if (slug === 'channels') {
      return { id: String(record.id), label: String(record.name), hint: `@${String(record.handle)} · ${String(record.followerCount)} followers`, href: `/app/channels/${record.id}` }
    }
    if (slug === 'communities') {
      return { id: String(record.id), label: String(record.name), hint: `${String(record.memberCount)} members`, href: `/app/communities/${record.id}` }
    }
    const kind = String(record.kind ?? '')
    if (slug === 'documents' && kind !== 'document') return { id: String(record.id), label: String(record.name), hint: 'not a document' }
    return { id: String(record.id), label: String(record.name), hint: String(kind), href: `/app/media/viewer/${record.id}` }
  })
  const filtered = slug === 'documents' ? rows.filter((row) => row.hint === 'document') : rows

  return (
    <div className="space-y-4 bg-[var(--bg)]">
      <h1 className="text-[17px] font-semibold">{title}</h1>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void run(q)
        }}
      >
        <Input value={q} onChange={(event) => setQ(event.target.value)} placeholder={`Search ${slug}`} aria-label={`Search ${slug}`} />
        <Button type="submit" loading={pending}>Search</Button>
      </form>
      {pending ? <Spinner label="Searching" /> : null}
      {!pending && results && filtered.length === 0 ? <EmptyState title="No matches" description={`Nothing matched “${q}”.`} /> : null}
      {filtered.length > 0 ? (
        <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          {filtered.map((row) => (
            <li key={row.id}>
              <Link href={row.href ?? '#'} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--divider)]">
                {slug === 'contacts' ? <Avatar name={row.label} src={row.avatarUrl ?? null} size="xs" /> : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{row.label}</span>
                  <span className="block truncate text-[11.5px] text-[var(--muted)]">{row.hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
