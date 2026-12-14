'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Dialog, FieldError, FormField, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function AccountDangerZone() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setPending(true)
    setError(null)
    try {
      await api.post('/api/settings/account', { confirm, password })
      toast('Account deleted', 'success')
      router.push('/')
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--error)]/40 bg-[var(--surface)] p-4">
      <p className="text-[13.5px] font-semibold text-[var(--error)]">Delete account</p>
      <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
        Your profile is anonymised, sessions are revoked and your contact rows are removed. Messages you sent stay in
        other people’s chats, attributed to “Deleted account”.
      </p>
      <Button variant="danger" className="mt-3" onClick={() => setOpen(true)}>Delete my account</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delete account permanently?"
        description="Type DELETE and confirm your password. This cannot be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" loading={pending} disabled={confirm !== 'DELETE' || password.length < 1} onClick={remove}>Delete</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Type DELETE to confirm" htmlFor="confirm">
            <Input id="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          </FormField>
          <FormField label="Password" htmlFor="password">
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </FormField>
          <FieldError>{error}</FieldError>
        </div>
      </Dialog>
    </div>
  )
}
