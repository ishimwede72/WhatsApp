'use client'

import { useEffect, useState } from 'react'
import { Button, EmptyState, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { PublicUser } from '@/lib/services/users'

export function CommunityInvitePanel({ communityId, canInvite }: { communityId: string; canInvite: boolean }) {
  const [q, setQ] = useState('')
  const [users, setUsers] = useState<PublicUser[]>([])
  const [invited, setInvited] = useState<string[]>([])
  const [pending, setPending] = useState<string | null>(null)

  useEffect(() => {
    if (!q.trim()) {
      setUsers([])
      return
    }
    const timer = setTimeout(() => {
      api
        .get<PublicUser[]>(`/api/users?q=${encodeURIComponent(q)}`)
        .then((res) => setUsers(res.data))
        .catch(() => undefined)
    }, 250)
    return () => clearTimeout(timer)
  }, [q])

  if (!canInvite) {
    return <p className="text-[13px] text-[var(--text-secondary)]">Only community admins can invite new members.</p>
  }

  return (
    <div className="space-y-3">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people by name or email" aria-label="Search people" />
      {q && users.length === 0 ? <EmptyState title="No matches" description="Nobody matches that search." /> : null}
      <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
        {users.map((user) => (
          <li key={user.id} className="flex items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1 truncate text-[13.5px]">{user.name}</span>
            <Button
              size="sm"
              loading={pending === user.id}
              disabled={invited.includes(user.id)}
              onClick={async () => {
                setPending(user.id)
                try {
                  await api.post(`/api/communities/${communityId}/members`, { userIds: [user.id] })
                  setInvited((prev) => [...prev, user.id])
                  toast(`${user.name} added`, 'success')
                } catch (error) {
                  toast(errorMessage(error), 'error')
                } finally {
                  setPending(null)
                }
              }}
            >
              {invited.includes(user.id) ? 'Added' : 'Add'}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
