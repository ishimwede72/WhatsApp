'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function TwoStepForm() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      const challenge = typeof window !== 'undefined' ? sessionStorage.getItem('two-step-challenge') : null
      await api.post('/api/auth/two-step', { code, challengeId: challenge ?? undefined })
      sessionStorage.removeItem('two-step-challenge')
      router.push('/app/chats')
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-[24px] font-semibold tracking-tight">Two-step verification</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        Enter the 6-digit code from your authenticator app or the SMS code shown on your chosen second factor.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <FormField label="6-digit code" htmlFor="code" hint="Codes are single-use and expire after 5 minutes.">
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            required
            className="text-center text-[20px] tracking-[0.4em]"
          />
        </FormField>
        <FieldError>{error}</FieldError>
        <Button type="submit" loading={pending} disabled={code.length !== 6} className="w-full">
          Verify
        </Button>
      </form>
      <p className="mt-6 text-[12.5px] text-[var(--text-secondary)]">
        Lost access to your second factor? Use a recovery code or{' '}
        <a className="font-semibold text-[var(--primary)]" href="/auth/recovery">start account recovery</a>.
      </p>
    </div>
  )
}
