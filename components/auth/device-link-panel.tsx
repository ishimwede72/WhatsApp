'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Copy, KeyRound, RefreshCw } from 'lucide-react'
import { Button, FieldError, FormField, Input, Segmented, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

type Status = 'idle' | 'pending' | 'approved' | 'expired'

export function DeviceLinkPanel({ initialTab = 'code' }: { initialTab?: 'code' | 'show' }) {
  const [tab, setTab] = useState<'code' | 'show'>(initialTab)
  const [request, setRequest] = useState<{ code: string; expiresAt: string } | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [entry, setEntry] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function createRequest() {
    setError(null)
    setPending(true)
    try {
      const res = await api.post<{ code: string; expiresAt: string }>('/api/auth/device-link', {})
      setRequest(res.data)
      setStatus('pending')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  useEffect(() => {
    if (!request || status !== 'pending') return
    const timer = setInterval(async () => {
      try {
        const res = await api.get<{ status: string }>(`/api/auth/device-link?code=${request.code}`)
        if (res.data.status === 'approved') setStatus('approved')
        if (res.data.status === 'expired') setStatus('expired')
      } catch {
        /* transient polling failure — try again on the next tick */
      }
    }, 3000)
    return () => clearInterval(timer)
  }, [request, status])

  async function approve(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await api.patch('/api/auth/device-link', { code: entry.trim().toUpperCase() })
      toast('Device linked', 'success')
      setStatus('approved')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-[24px] font-semibold tracking-tight">Link a device</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        Pair this browser with an account you are already signed in to. Codes expire after two minutes.
      </p>
      <div className="mt-5">
        <Segmented
          ariaLabel="Link mode"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'code', label: 'Enter a code' },
            { value: 'show', label: 'Show a code' },
          ]}
        />
      </div>

      {tab === 'code' ? (
        <form onSubmit={approve} className="mt-5 space-y-4">
          <FormField label="Pairing code" htmlFor="entry" hint="8 characters, shown on the signed-in device.">
            <Input
              id="entry"
              value={entry}
              onChange={(e) => setEntry(e.target.value.toUpperCase())}
              maxLength={8}
              autoCapitalize="characters"
              className="text-center font-mono text-[18px] tracking-[0.3em]"
              placeholder="ABCD1234"
            />
          </FormField>
          <FieldError>{error}</FieldError>
          <Button type="submit" loading={pending} disabled={entry.trim().length !== 8} className="w-full">
            Approve this device
          </Button>
          <p className="text-[12px] text-[var(--text-secondary)]">
            You must be signed in for approval to succeed — that is what proves you own the account.
          </p>
        </form>
      ) : (
        <div className="mt-5 space-y-4">
          {!request ? (
            <Button onClick={createRequest} loading={pending} className="w-full">
              <KeyRound className="mr-1.5 h-4 w-4" aria-hidden /> Generate a pairing code
            </Button>
          ) : (
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 text-center">
              <p className="text-[12px] uppercase tracking-wide text-[var(--muted)]">Pairing code</p>
              <p className="mt-1 font-mono text-[28px] font-semibold tracking-[0.25em]">{request.code}</p>
              <p className="mt-2 text-[12px] text-[var(--text-secondary)]">
                {status === 'approved'
                  ? 'Approved on your other device.'
                  : status === 'expired'
                    ? 'This code expired. Generate a new one.'
                    : 'Enter this on the device you want to link.'}
              </p>
              <div className="mt-3 flex justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(request.code)
                    toast('Code copied')
                  }}
                >
                  <Copy className="mr-1 h-3.5 w-3.5" aria-hidden /> Copy
                </Button>
                <Button variant="outline" size="sm" onClick={createRequest}>
                  <RefreshCw className="mr-1 h-3.5 w-3.5" aria-hidden /> New code
                </Button>
              </div>
            </div>
          )}
          {status === 'approved' ? (
            <p className="flex items-center gap-2 text-[13px] font-medium text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden /> Device approved
            </p>
          ) : null}
        </div>
      )}

      <p className="mt-8 text-[13px]">
        <Link className="font-semibold text-[var(--primary)]" href="/auth/login">
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
