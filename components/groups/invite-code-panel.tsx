'use client'

import { useState } from 'react'
import { Copy, RefreshCw } from 'lucide-react'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function InviteCodePanel({ groupId, code, canManage }: { groupId: string; code: string | null; canManage: boolean }) {
  const [current, setCurrent] = useState(code)
  const [busy, setBusy] = useState(false)

  async function rotate() {
    setBusy(true)
    try {
      const res = await api.post<{ inviteCode: string }>(`/api/groups/${groupId}/invitations`, { rotate: true })
      setCurrent(res.data.inviteCode)
      toast('New invite code generated — the old one no longer works', 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    if (!current) return
    try {
      await navigator.clipboard.writeText(current)
      toast('Invite code copied', 'success')
    } catch {
      toast('Copy failed — select the code manually', 'error')
    }
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-[12px] uppercase tracking-wide text-[var(--text-muted)]">Invite code</p>
      <p className="mt-1 font-mono text-[20px] tracking-[0.2em]">{current ?? 'disabled'}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={copy} disabled={!current}>
          <Copy className="h-4 w-4" aria-hidden /> Copy code
        </Button>
        {canManage ? (
          <Button size="sm" onClick={rotate} disabled={busy}>
            <RefreshCw className="h-4 w-4" aria-hidden /> {busy ? 'Rotating…' : 'Rotate code'}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
