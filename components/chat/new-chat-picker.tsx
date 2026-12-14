'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Users, UserPlus, Search } from 'lucide-react'
import { Avatar, Button, EmptyState, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { ContactDTO } from '@/lib/services/contacts'

export function NewChatPicker({ contacts }: { contacts: ContactDTO[] }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle ? contacts.filter((c) => c.name.toLowerCase().includes(needle)) : contacts
  }, [contacts, q])

  async function startChat(contact: ContactDTO) {
    setPending(contact.userId)
    try {
      const res = await api.post<{ id: string }>('/api/conversations', { type: 'direct', participantId: contact.userId })
      router.push(`/app/chat/${res.data.id}`)
    } catch (error) {
      toast(errorMessage(error), 'error')
      setPending(null)
    }
  }

  return (
    <div className="flex h-full flex-col bg-[var(--bg)]">
      <header className="flex items-center gap-2 border-b border-[var(--divider)] bg-[var(--surface)] px-3 py-2.5">
        <Link
          href="/app/chats"
          aria-label="Back to chats"
          className="grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--divider)]"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <h1 className="text-[16px] font-semibold">New chat</h1>
      </header>

      <div className="border-b border-[var(--divider)] bg-[var(--surface)] px-3 py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--text-muted)]" aria-hidden />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search contacts"
            aria-label="Search contacts"
            className="pl-8"
          />
        </div>
      </div>

      <div className="flex gap-2 px-3 py-3">
        <Link
          href="/app/groups/new"
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] font-medium hover:bg-[var(--divider)]"
        >
          <Users className="h-4 w-4 text-[var(--primary)]" aria-hidden /> New group
        </Link>
        <Link
          href="/app/contacts/new"
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] font-medium hover:bg-[var(--divider)]"
        >
          <UserPlus className="h-4 w-4 text-[var(--primary)]" aria-hidden /> Add contact
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden />}
            title="No contacts to show"
            description={contacts.length ? 'No contact matches that search.' : 'Add a contact first — you need someone to talk to.'}
            action={
              <Link href="/app/contacts/new">
                <Button size="sm">Add a contact</Button>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-[var(--divider)]">
            {filtered.map((contact) => (
              <li key={contact.id}>
                <button
                  type="button"
                  onClick={() => startChat(contact)}
                  disabled={pending !== null}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[var(--divider)] disabled:opacity-60"
                >
                  <Avatar src={contact.avatarUrl} name={contact.name} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">{contact.name}</span>
                    <span className="block truncate text-[12px] text-[var(--text-secondary)]">
                      {pending === contact.userId ? 'Opening chat…' : contact.about ?? contact.presence}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
