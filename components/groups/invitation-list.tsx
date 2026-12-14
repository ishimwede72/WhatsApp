'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'

export function InvitationList({
  invitations,
}: {
  invitations: { id: string; groupId: string; groupName: string; inviter: string; createdAt: string }[]
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)

  async function respond(invitationId: string, accept: boolean) {
    setBusy(invitationId)
    try {
      await api.post('/api/groups/invitations', { invitationId, accept })
      toast(accept ? 'Joined the group' : 'Invitation declined', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
      {invitations.map((invite) => (
        <li key={invite.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium">{invite.groupName}</p>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Invited by {invite.inviter} · {formatDateTime(invite.createdAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => respond(invite.id, false)} disabled={busy !== null}>
              Decline
            </Button>
            <Button size="sm" onClick={() => respond(invite.id, true)} disabled={busy !== null}>
              {busy === invite.id ? 'Joining…' : 'Join'}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}
