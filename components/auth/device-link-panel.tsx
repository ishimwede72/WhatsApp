'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'
import { ArrowRight, ExternalLink, Info, KeyRound, Link2, Loader2 } from 'lucide-react'
import { api, errorMessage } from '@/lib/api/client'
import { Button, FieldError, FormField, Input } from '@/components/ui'

type PairingRequest = { code: string; expiresAt: string }

/**
 * WhatsApp Web's "Scan to log in" screen.
 *
 * The QR encodes a real, single-use pairing URL served by this deployment's device-link API:
 * scanning it opens this page with `?code=…`, where the signed-in owner approves the pairing.
 * Nothing is simulated — an unapproved code simply expires after two minutes.
 */
export function DeviceLinkPanel({
  initialTab = 'scan',
  initialCode,
}: {
  initialTab?: 'scan' | 'code'
  initialCode?: string
}) {
  const router = useRouter()
  const [tab, setTab] = useState<'scan' | 'code'>(initialTab)
  const [request, setRequest] = useState<PairingRequest | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [qrError, setQrError] = useState<string | null>(null)
  const [approvedCode, setApprovedCode] = useState<string | null>(null)
  const [entry, setEntry] = useState((initialCode ?? '').toUpperCase())
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  // Mint a pairing code and render it as a QR of our own approval URL.
  useEffect(() => {
    if (tab !== 'scan') return
    let cancelled = false
    void (async () => {
      try {
        const res = await api.post<PairingRequest>('/api/auth/device-link', {})
        if (cancelled) return
        setRequest(res.data)
        const target = `${window.location.origin}/auth/device-link?code=${encodeURIComponent(res.data.code)}`
        const svg = await QRCode.toString(target, {
          type: 'svg',
          margin: 0,
          width: 284,
          color: { dark: '#111b21', light: '#ffffff' },
          errorCorrectionLevel: 'M',
        })
        if (!cancelled) setQr(svg)
      } catch (err) {
        if (!cancelled) setQrError(errorMessage(err))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [tab])

  // The scanned URL is only approvable by a signed-in owner; say so plainly instead of failing later.
  useEffect(() => {
    if (tab !== 'code' || !initialCode) return
    void (async () => {
      try {
        const res = await api.get<{ user: { id: string } | null }>('/api/auth/session')
        setSignedIn(Boolean(res.data?.user))
      } catch {
        setSignedIn(false)
      }
    })()
  }, [tab, initialCode])

  // Poll for approval — the same transition WhatsApp Web performs after a scan.
  useEffect(() => {
    if (!request || approvedCode) return
    const timer = window.setInterval(async () => {
      try {
        const res = await api.get<{ status: string }>(`/api/auth/device-link?code=${request.code}`)
        if (res.data.status === 'approved') {
          window.clearInterval(timer)
          setApprovedCode(request.code)
          await new Promise((resolve) => setTimeout(resolve, 900))
          router.replace('/app/chats')
          router.refresh()
        }
      } catch {
        /* transient — retry on the next tick */
      }
    }, 3000)
    return () => window.clearInterval(timer)
  }, [request, approvedCode, router])

  async function approve(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await api.patch('/api/auth/device-link', { code: entry.trim().toUpperCase() })
      setApprovedCode(entry.trim().toUpperCase())
      await new Promise((resolve) => setTimeout(resolve, 700))
      router.replace('/app/chats')
      router.refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      <h1 className="text-[26px] font-normal leading-tight text-[#111b21] sm:text-[28px]">Scan to log in</h1>

      {approvedCode ? (
        <div className="mt-8 flex items-center gap-3 rounded-lg bg-[#e7fce3] px-4 py-3">
          <Loader2 className="h-5 w-5 animate-spin text-[#008069]" aria-hidden />
          <p className="text-[14.5px] text-[#111b21]">Device approved — opening your chats…</p>
        </div>
      ) : tab === 'scan' ? (
        <div className="mt-6 grid gap-8 sm:grid-cols-[1fr_auto] sm:gap-10">
          <div>
            <ol className="space-y-4">
              <li className="flex items-start gap-3.5">
                <StepBadge>1</StepBadge>
                <span className="pt-0.5 text-[15px] leading-relaxed text-[#3b4a54]">
                  Scan the QR code with your phone’s camera
                </span>
              </li>
              <li className="flex items-start gap-3.5">
                <StepBadge>2</StepBadge>
                <span className="pt-0.5 text-[15px] leading-relaxed text-[#3b4a54]">
                  Tap the link to open{' '}
                  <span className="inline-flex translate-y-[3px] items-center gap-1 font-medium text-[#111b21]">
                    WhatsApp
                    <span className="grid h-[18px] w-[18px] place-items-center rounded-full bg-[#25d366] text-white">
                      <svg viewBox="0 0 24 24" className="h-[12px] w-[12px]" fill="currentColor" aria-hidden>
                        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Z" />
                      </svg>
                    </span>
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-3.5">
                <StepBadge>3</StepBadge>
                <span className="pt-0.5 text-[15px] leading-relaxed text-[#3b4a54]">
                  Scan the QR code again to link to your account
                </span>
              </li>
            </ol>

            <Link
              href="/app/help"
              className="mt-5 inline-flex items-center gap-1 text-[14px] text-[#111b21] underline decoration-[#25d366] decoration-2 underline-offset-4"
            >
              Need help? <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </Link>

            <div className="mt-9 space-y-4">
              <label className="flex cursor-pointer items-center gap-2 text-[14px] text-[#3b4a54]">
                <input type="checkbox" defaultChecked className="h-[18px] w-[18px] accent-[#25d366]" />
                Stay logged in on this browser
                <Info className="h-3.5 w-3.5 text-[#8696a0]" aria-hidden />
              </label>

              <button
                type="button"
                onClick={() => setTab('code')}
                className="inline-flex items-center gap-1.5 text-[14px] text-[#111b21] underline decoration-[#25d366] decoration-2 underline-offset-4"
              >
                Log in with phone number <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center sm:w-[284px]">
            {qr ? (
              <div
                role="img"
                aria-label="Log in QR code"
                className="h-[284px] w-[284px] [&>svg]:h-full [&>svg]:w-full"
                // Generated locally by the `qrcode` package from our own pairing URL.
                dangerouslySetInnerHTML={{ __html: qr }}
              />
            ) : (
              <div className="grid h-[284px] w-[284px] place-items-center bg-[#f7f8fa] text-[#8696a0]">
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
                  <span className="text-[12.5px]">Preparing a login code…</span>
                </div>
              </div>
            )}
            {qrError ? (
              <p role="alert" className="mt-3 text-center text-[12.5px] text-[#ea0038]">
                {qrError}. You can still{' '}
                <Link href="/auth/login" className="underline">
                  sign in with a password
                </Link>
                .
              </p>
            ) : (
              <p className="mt-3 text-center text-[12px] text-[#8696a0]">
                {request ? 'This code expires after two minutes.' : null}
              </p>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={approve} className="mt-6 space-y-4">
          <p className="text-[14.5px] leading-relaxed text-[#3b4a54]">
            Enter the 8-character pairing code shown on the device that is already signed in. You must be signed in here
            too — that is what proves you own the account.
          </p>
          {signedIn === false ? (
            <p role="status" className="rounded-lg bg-[#fff3e0] px-3 py-2.5 text-[13.5px] leading-relaxed text-[#7a4a00]">
              You are not signed in on this browser, so this pairing cannot be approved yet.{' '}
              <Link href="/auth/login?next=/app/chats" className="font-medium underline">
                Sign in first
              </Link>{' '}
              — then open this link again.
            </p>
          ) : null}
          <FormField label="Pairing code" htmlFor="entry" hint="Expires after two minutes.">
            <Input
              id="entry"
              value={entry}
              onChange={(event) => setEntry(event.target.value.toUpperCase())}
              maxLength={8}
              autoCapitalize="characters"
              autoComplete="one-time-code"
              className="h-11 text-center font-mono text-[18px] tracking-[0.3em]"
              placeholder="ABCD1234"
            />
          </FormField>
          <FieldError>{error}</FieldError>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" loading={pending} disabled={entry.trim().length !== 8}>
              <Link2 className="h-4 w-4" aria-hidden /> Approve this device
            </Button>
            <button
              type="button"
              onClick={() => setTab('scan')}
              className="inline-flex items-center gap-1 text-[14px] text-[#111b21] underline decoration-[#25d366] decoration-2 underline-offset-4"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden /> Scan a QR code instead
            </button>
          </div>
          <p className="text-[12.5px] text-[#8696a0]">
            Prefer a password?{' '}
            <Link href="/auth/login" className="underline">
              Sign in instead
            </Link>
            .
          </p>
        </form>
      )}
    </div>
  )
}

function StepBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-[3px] grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[#8696a0] text-[11px] text-[#54656f]">
      {children}
    </span>
  )
}
