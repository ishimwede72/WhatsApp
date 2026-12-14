'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Dialog, FieldError, Input, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'

type Security = {
  twoStepEnabled: boolean
  recoveryEmail: string | null
  sessions: { id: string; ip: string | null; device: string; lastUsedAt: string; createdAt: string }[]
  audit: { id: string; action: string; ip: string | null; createdAt: string }[]
}

export function SecurityPanel({ security, reducedMotion }: { security: Security; reducedMotion: boolean }) {
  const router = useRouter()
  const [twoStep, setTwoStep] = useState(security.twoStepEnabled)
  const [dialog, setDialog] = useState<'enable' | 'disable' | null>(null)
  const [pin, setPin] = useState('')
  const [recoveryEmail, setRecoveryEmail] = useState(security.recoveryEmail ?? '')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function openDialog(mode: 'enable' | 'disable') {
    setPin('')
    setError(null)
    setDialog(mode)
  }

  async function submit() {
    if (!dialog) return
    if (!/^\d{6}$/.test(pin)) {
      setError('Enter the six-digit PIN')
      return
    }
    setPending(true)
    setError(null)
    try {
      await api.post('/api/auth/two-step/toggle', {
        enabled: dialog === 'enable',
        pin,
        recoveryEmail: dialog === 'enable' ? recoveryEmail || undefined : undefined,
      })
      setTwoStep(dialog === 'enable')
      toast(dialog === 'enable' ? 'Two-step verification enabled' : 'Two-step verification disabled', 'success')
      setDialog(null)
      router.refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="divide-y divide-[var(--divider)] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4">
        <Switch
          label="Two-step verification"
          description="Ask for a six-digit PIN after your password"
          checked={twoStep}
          onChange={(next) => openDialog(next ? 'enable' : 'disable')}
          disabled={pending}
        />
        <Switch label="Reduce motion" description="Disable non-essential animation (saved in appearance preferences)" checked={reducedMotion} onChange={async (next) => {
          try {
            await api.patch('/api/settings/appearance', { reducedMotion: next })
            toast('Preference saved', 'success')
            router.refresh()
          } catch (error) {
            toast(errorMessage(error), 'error')
          }
        }} />
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="text-[13.5px] font-medium">Active sessions</p>
        <ul className="mt-2 divide-y divide-[var(--divider)] text-[12.5px]">
          {security.sessions.map((session) => (
            <li key={session.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 flex-1 truncate">{session.device}</span>
              <span className="shrink-0 text-[11px] text-[var(--muted)]">{formatDateTime(session.lastUsedAt)}</span>
            </li>
          ))}
          {security.sessions.length === 0 ? <li className="py-2 text-[var(--text-secondary)]">No active sessions.</li> : null}
        </ul>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="text-[13.5px] font-medium">Recent security activity</p>
        <ul className="mt-2 space-y-1.5 text-[12.5px] text-[var(--text-secondary)]">
          {security.audit.map((entry) => (
            <li key={entry.id} className="flex justify-between gap-2">
              <span>{entry.action}</span>
              <span className="text-[11px] text-[var(--muted)]">{formatDateTime(entry.createdAt)}</span>
            </li>
          ))}
          {security.audit.length === 0 ? <li>No activity recorded yet.</li> : null}
        </ul>
      </div>

      <Dialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog === 'enable' ? 'Turn on two-step verification' : 'Turn off two-step verification'}
        description={
          dialog === 'enable'
            ? 'Choose a six-digit PIN. You will enter it after your password when signing in on a new device.'
            : 'Confirm your PIN to disable the second factor.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)} disabled={pending}>Cancel</Button>
            <Button onClick={submit} loading={pending} variant={dialog === 'disable' ? 'danger' : 'primary'}>
              {dialog === 'enable' ? 'Turn on' : 'Turn off'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-[12.5px] font-medium" htmlFor="two-step-pin">Six-digit PIN</label>
          <Input
            id="two-step-pin"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
          />
          {dialog === 'enable' ? (
            <>
              <label className="block text-[12.5px] font-medium" htmlFor="two-step-email">Recovery email (optional)</label>
              <Input
                id="two-step-email"
                type="email"
                value={recoveryEmail}
                onChange={(event) => setRecoveryEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </>
          ) : null}
          <FieldError>{error}</FieldError>
        </div>
      </Dialog>
    </div>
  )
}
