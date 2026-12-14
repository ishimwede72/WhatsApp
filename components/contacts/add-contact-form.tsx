'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, UserPlus } from 'lucide-react'
import { Avatar, Button, EmptyState, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

type Found = { id: string; name: string; about: string | null; email?: string; phone?: string; avatarUrl?: string | null }

export function AddContactForm() {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Found[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [label, setLabel] = useState('')

  async function search(e: React.FormEvent) {
    e.preventDefault()
    if (q.trim().length < 2) return
    setSearching(true)
    try {
      const res = await api.get<Found[]>(`/api/search/contacts?q=${encodeURIComponent(q.trim())}`)
      setResults(res.data)
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setSearching(false)
    }
  }

  async function add(person: Found) {
    setBusy(person.id)
    try {
      await api.post('/api/contacts', { contactUserId: person.id, name: label.trim() || person.name })
      toast(`${label.trim() || person.name} added to contacts`, 'success')
      router.push('/app/contacts')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={search} className="flex gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" aria-label="Search people" />
        <Button type="submit" disabled={searching || q.trim().length < 2}>
          <Search className="h-4 w-4" aria-hidden /> {searching ? 'Searching' : 'Search'}
        </Button>
      </form>

      <div>
        <label htmlFor="contact-label" className="mb-1 block text-[12.5px] font-medium text-[var(--text-secondary)]">
          Save as (optional)
        </label>
        <Input id="contact-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="A name only you see" />
      </div>

      {results === null ? (
        <p className="text-[12.5px] text-[var(--text-muted)]">Search runs against accounts by name, email or phone.</p>
      ) : results.length === 0 ? (
        <EmptyState title="No matching accounts" description="Check the spelling, or invite them to create an account first." />
      ) : (
        <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          {results.map((person) => (
            <li key={person.id} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar name={person.name} src={person.avatarUrl ?? null} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{person.name}</p>
                <p className="truncate text-[12px] text-[var(--text-secondary)]">{person.about ?? 'No about text'}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => add(person)} disabled={busy !== null}>
                <UserPlus className="h-4 w-4" aria-hidden /> {busy === person.id ? 'Adding' : 'Add'}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
