'use client'

import { useState } from 'react'
import { Button, FieldError, FormField, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ProfileContactForm({
  mode,
  userId,
  initial,
  verified,
}: {
  mode: 'phone' | 'email'
  userId: string
  initial: string
  verified: boolean
  previews: string
  privacyValue: string
}) {
  const [value, setValue] = useState(initial)
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'enter' | 'verify'>('enter')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function requestCode(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await api.post('/api/auth/verify/request', { channel: mode, target: value, userId })
      setStep('verify')
      toast('Verification code sent', 'success')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  async function confirmCode(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await api.post('/api/auth/verify', { channel: mode, code })
      toast(`${mode === 'phone' ? 'Phone' : 'Email'} verified`, 'success')
      setStep('enter')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-[12.5px] text-[var(--text-secondary)]">
        Current {mode}: <span className="font-medium text-[var(--text)]">{initial || 'not set'}</span>{' '}
        <span className={verified ? 'text-[var(--success)]' : 'text-[var(--warning)]'}>{verified ? '(verified)' : '(unverified)'}</span>
      </p>
      {step === 'enter' ? (
        <form onSubmit={requestCode} className="space-y-3" noValidate>
          <FormField label={mode === 'phone' ? 'New phone number' : 'New email address'} htmlFor="value">
            <Input
              id="value"
              type={mode === 'email' ? 'email' : 'tel'}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
              autoComplete={mode === 'email' ? 'email' : 'tel'}
            />
          </FormField>
          <FieldError>{error}</FieldError>
          <Button type="submit" loading={pending}>Send verification code</Button>
        </form>
      ) : (
        <form onSubmit={confirmCode} className="space-y-3" noValidate>
          <FormField label="Verification code" htmlFor="code" hint="Six digits">
            <Input id="code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required />
          </FormField>
          <FieldError>{error}</FieldError>
          <Button type="submit" loading={pending} disabled={code.length !== 6}>Verify</Button>
        </form>
      )}
    </div>
  )
}
