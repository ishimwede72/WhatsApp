'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Users } from 'lucide-react'
import { Avatar, Button, Input, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { ContactDTO } from '@/lib/services/contacts'

export function CreateGroupForm({ contacts }: { contacts: ContactDTO[] }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2) return toast('Give the group a name', 'error')
    if (selected.length === 0) return toast('Pick at least one member', 'error')
    setBusy(true)
    try {
      const res = await api.post<{ groupId: string; conversationId: string }>('/api/groups', {
        name: name.trim(),
        description: description.trim() || undefined,
        participantIds: selected,
      })
      toast('Group created', 'success')
      router.push(`/app/chat/${res.data.conversationId}`)
    } catch (error) {
      toast(errorMessage(error), 'error')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="group-name" className="text-[12.5px] font-medium text-[var(--text-secondary)]">Group name</label>
        <Input id="group-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Design Guild" required />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="group-desc" className="text-[12.5px] font-medium text-[var(--text-secondary)]">Description (optional)</label>
        <Textarea id="group-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={500} placeholder="What is this group for?" />
      </div>

      <div>
        <p className="mb-1.5 text-[12.5px] font-medium text-[var(--text-secondary)]">
          Members · {selected.length} selected
        </p>
        {contacts.length === 0 ? (
          <p className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-4 text-center text-[12.5px] text-[var(--text-secondary)]">
            You need contacts before you can form a group.
          </p>
        ) : (
          <ul className="max-h-72 divide-y divide-[var(--divider)] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
            {contacts.map((c) => {
              const active = selected.includes(c.userId)
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => toggle(c.userId)}
                    aria-pressed={active}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[var(--divider)]"
                  >
                    <Avatar name={c.name} src={c.avatarUrl} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[13.5px]">{c.name}</span>
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full border ${
                        active ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-contrast)]' : 'border-[var(--border)]'
                      }`}
                    >
                      {active ? <Check className="h-3 w-3" aria-hidden /> : null}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <Button type="submit" disabled={busy || !contacts.length}>
        <Users className="h-4 w-4" aria-hidden /> {busy ? 'Creating…' : 'Create group'}
      </Button>
    </form>
  )
}
