'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Phone, Video } from 'lucide-react'
import { Avatar, Button, EmptyState, Input, Segmented, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { ContactDTO } from '@/lib/services/contacts'

export function StartCallPanel({
  contacts,
  preselect,
  initialType,
}: {
  contacts: ContactDTO[]
  preselect: string | null
  initialType: 'voice' | 'video'
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<string[]>(preselect ? [preselect] : [])
  const [type, setType] = useState<'voice' | 'video'>(initialType)
  const [q, setQ] = useState('')
  const [pending, setPending] = useState(false)

  const filtered = contacts.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))

  function toggle(userId: string) {
    setSelected((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : prev.length >= 4 ? prev : [...prev, userId]))
  }

  async function start() {
    if (selected.length === 0) return toast('Pick at least one person', 'error')
    setPending(true)
    try {
      const res = await api.post<{ callId: string }>('/api/calls', { type, participantIds: selected })
      router.push(`/app/calls/${res.data.callId}/${type}`)
    } catch (error) {
      toast(errorMessage(error), 'error')
      setPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <Segmented
        ariaLabel="Call type"
        value={type}
        onChange={setType}
        options={[
          { value: 'voice', label: 'Voice' },
          { value: 'video', label: 'Video' },
        ]}
      />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter contacts" aria-label="Filter contacts" />
      {filtered.length === 0 ? (
        <EmptyState title="No contacts" description="Add contacts first to call them quickly." />
      ) : (
        <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          {filtered.map((contact) => {
            const active = selected.includes(contact.userId)
            return (
              <li key={contact.id}>
                <button
                  onClick={() => toggle(contact.userId)}
                  aria-pressed={active}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[var(--divider)]"
                >
                  <Avatar name={contact.name} src={contact.avatarUrl} size="xs" presence={contact.presence as 'online' | 'away' | 'offline'} />
                  <span className="min-w-0 flex-1 truncate text-[13.5px]">{contact.name}</span>
                  <span className="text-[11.5px] text-[var(--muted)]">{active ? 'selected' : contact.presence}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-[11.5px] text-[var(--muted)]">Mesh calls support up to 4 people. {selected.length}/4 selected.</p>
      <Button onClick={start} loading={pending} disabled={selected.length === 0}>
        {type === 'video' ? <Video className="mr-1.5 h-4 w-4" aria-hidden /> : <Phone className="mr-1.5 h-4 w-4" aria-hidden />}
        Start {type} call
      </Button>
    </div>
  )
}
