'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, ConfirmDialog, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'

export function SessionList({
  sessions,
}: {
  sessions: { id: string; ip: string | null; user_agent: string | null; last_used_at: string | Date; created_at: string | Date; current: boolean }[]
}) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)

  async function revokeOthers() {
    setPending(true)
    try {
      const res = await api.del<{ revoked: number }>('/api/settings/sessions')
      toast(`${res.data.revoked} other session${res.data.revoked === 1 ? '' : 's'} signed out`, 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
      setConfirming(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
        <ul className="divide-y divide-[var(--divider)]">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{session.user_agent?.slice(0, 60) ?? 'Unknown browser'}</p>
                <p className="text-[11.5px] text-[var(--muted)]">{session.ip ?? 'unknown ip'} · last used {formatDateTime(session.last_used_at)}</p>
              </div>
              {session.current ? <span className="shrink-0 rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">this device</span> : null}
            </li>
          ))}
          {sessions.length === 0 ? <li className="px-4 py-3 text-[13px] text-[var(--text-secondary)]">No sessions.</li> : null}
        </ul>
      </div>
      <Button variant="outline" onClick={() => setConfirming(true)} disabled={sessions.length <= 1}>Sign out everywhere else</Button>
      <ConfirmDialog
        open={confirming}
        title="Sign out other sessions?"
        description="Every session except this one is revoked immediately."
        confirmLabel="Sign out others"
        destructive
        loading={pending}
        onCancel={() => setConfirming(false)}
        onConfirm={revokeOthers}
      />
    </div>
  )
}
