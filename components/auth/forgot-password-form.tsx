'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, FieldError, FormField, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ForgotPasswordForm() {
  const [identifier, setIdentifier] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await api.post('/api/auth/recover', { identifier })
      setSent(true)
      toast('If that account exists, a reset link is on its way', 'success')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-10">
        <h1 className="text-[24px] font-semibold tracking-tight">Check your messages</h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          If an account exists for <span className="font-medium text-[var(--text)]">{identifier}</span>, we sent a
          single-use reset link that expires in 30 minutes. The response is identical for every address, so nobody can
          use this form to discover accounts.
        </p>
        <Link href="/auth/login" className="mt-6 inline-flex text-[13px] font-semibold text-[var(--primary)]">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-[24px] font-semibold tracking-tight">Reset your password</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        Enter the email address or phone number on your account and we will send a reset link.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <FormField label="Email or phone" htmlFor="identifier">
          <Input
            id="identifier"
            name="identifier"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="you@example.com"
            required
            aria-invalid={Boolean(error)}
          />
        </FormField>
        <FieldError>{error}</FieldError>
        <Button type="submit" loading={pending} className="w-full">
          Send reset link
        </Button>
      </form>
      <p className="mt-6 text-[13px] text-[var(--text-secondary)]">
        Remembered it? <Link className="font-semibold text-[var(--primary)]" href="/auth/login">Sign in</Link>
      </p>
    </div>
  )
}
