'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, UserPlus } from 'lucide-react'
import { Avatar, Button, EmptyState, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { PublicUser } from '@/lib/services/users'

export function OnboardingContactsStep({ suggestions }: { suggestions: PublicUser[] }) {
  const router = useRouter()
  const [added, setAdded] = useState<string[]>([])
  const [pending, setPending] = useState<string | null>(null)

  async function add(user: PublicUser) {
    setPending(user.id)
    try {
      await api.post('/api/contacts', { contactUserId: user.id, name: user.name })
      setAdded((prev) => [...prev, user.id])
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="space-y-4">
      {suggestions.length === 0 ? (
        <EmptyState title="Nobody to suggest yet" description="Once other people join this deployment they will appear here." />
      ) : (
        <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          {suggestions.map((user) => (
            <li key={user.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{user.name}</p>
                <p className="truncate text-[12px] text-[var(--text-secondary)]">{user.about ?? 'No about text'}</p>
              </div>
              <Button
                size="sm"
                variant={added.includes(user.id) ? 'outline' : 'primary'}
                loading={pending === user.id}
                onClick={() => add(user)}
                disabled={added.includes(user.id)}
              >
                {added.includes(user.id) ? <><Check className="mr-1 h-3.5 w-3.5" aria-hidden /> Added</> : <><UserPlus className="mr-1 h-3.5 w-3.5" aria-hidden /> Add</>}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Button onClick={() => router.push('/onboarding/preferences')}>Continue</Button>
        <Button variant="ghost" onClick={() => router.push('/onboarding/complete')}>Finish setup</Button>
      </div>
    </div>
  )
}
