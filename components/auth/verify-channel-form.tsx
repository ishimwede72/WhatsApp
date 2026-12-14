'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function VerifyChannelForm({ channel }: { channel: 'email' | 'phone' }) {
  const router = useRouter()
  const [target, setTarget] = useState('')
  const [code, setCode] = useState('')
  const [devCode, setDevCode] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function request() {
    setPending(true)
    setError(null)
    try {
      const res = await api.post<{ sent: boolean; devCode?: string }>('/api/auth/verify/request', { channel, target })
      setSent(true)
      setDevCode(res.data.devCode ?? null)
      toast('Verification code sent', 'success')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await api.post('/api/auth/verify', { channel, target, code })
      toast('Verified', 'success')
      router.push('/app/chats')
      router.refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.01em]">Verify your {channel}</h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
          We send a six-digit code and check it server-side with an attempt limit and a resend cooldown.
        </p>
      </div>

      {!sent ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void request()
          }}
        >
          <FormField label={channel === 'email' ? 'Email address' : 'Phone number'} htmlFor="target">
            <Input
              id="target"
              type={channel === 'email' ? 'email' : 'tel'}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              placeholder={channel === 'email' ? 'you@example.com' : '+250 7…'}
              required
              autoComplete={channel === 'email' ? 'email' : 'tel'}
            />
          </FormField>
          <FieldError>{error}</FieldError>
          <Button type="submit" loading={pending} className="w-full" disabled={!target.trim()}>Send code</Button>
        </form>
      ) : (
        <form className="space-y-3" onSubmit={confirm}>
          <FormField label="Six-digit code" htmlFor="code" hint={devCode ? `Development code: ${devCode}` : undefined}>
            <Input id="code" inputMode="numeric" pattern="[0-9]*" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} required autoComplete="one-time-code" />
          </FormField>
          <FieldError>{error}</FieldError>
          <Button type="submit" loading={pending} className="w-full" disabled={code.length !== 6}>Verify {channel}</Button>
          <Button type="button" variant="ghost" className="w-full" onClick={request} disabled={pending}>Resend code</Button>
        </form>
      )}

      <p className="text-[12.5px]">
        <Link className="text-[var(--primary)]" href={`/auth/verify/${channel === 'email' ? 'phone' : 'email'}`}>
          Verify by {channel === 'email' ? 'phone' : 'email'} instead
        </Link>
      </p>
    </div>
  )
}
