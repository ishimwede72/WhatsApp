'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button, FieldError, FormField, Input, PasswordInput, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ResetPasswordForm({ initialIdentifier }: { initialIdentifier: string }) {
  const [identifier, setIdentifier] = useState(initialIdentifier)
  const [code, setCode] = useState('')
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (!identifier.trim()) {
      setError('Enter the email or phone the reset code was sent to')
      return
    }
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from the reset message')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match')
      return
    }
    setPending(true)
    try {
      await api.post('/api/auth/recover', { identifier, code, password })
      toast('Password updated — sign in with your new password', 'success')
      router.push('/auth/login')
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-[24px] font-semibold tracking-tight">Choose a new password</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        Use at least 10 characters. All your other sessions are signed out after a reset.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <FormField label="Email or phone" htmlFor="identifier">
          <Input id="identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
        </FormField>
        <FormField label="Reset code" htmlFor="code" hint="Six digits from the reset message.">
          <Input
            id="code"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            required
            className="text-center font-mono tracking-[0.3em]"
          />
        </FormField>
        <FormField label="New password" htmlFor="password">
          <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={10} />
        </FormField>
        <FormField label="Confirm new password" htmlFor="confirm">
          <PasswordInput id="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required minLength={10} />
        </FormField>
        <FieldError>{error}</FieldError>
        <Button type="submit" loading={pending} className="w-full">
          Update password
        </Button>
      </form>
      <p className="mt-4 text-[12.5px] text-[var(--text-secondary)]">
        Need a new code? <Link className="font-semibold text-[var(--primary)]" href="/auth/forgot-password">Request one</Link>.
      </p>
    </div>
  )
}
