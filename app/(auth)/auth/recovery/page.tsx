import Link from 'next/link'
import { KeyRound, Mail } from 'lucide-react'
import { Row, Rows, Note } from '@/components/layout/page'

export const metadata = { title: 'Account recovery' }

export default function RecoveryPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-[24px] font-semibold tracking-tight">Account recovery</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        If you still have access to the recovery email on the account, request a single-use reset link. Otherwise use a
        trusted device that is already signed in.
      </p>
      <div className="mt-5">
        <Rows>
          <Row icon={<Mail className="h-4 w-4" aria-hidden />} title="Email me a reset link" description="Sent to the recovery address only" href="/auth/forgot-password" />
          <Row icon={<KeyRound className="h-4 w-4" aria-hidden />} title="Use a signed-in device" description="Link this browser from Settings → Devices" href="/auth/device-link" />
        </Rows>
      </div>
      <div className="mt-4">
        <Note>
          Recovery requests always return the same generic answer so an attacker cannot learn whether an address has an
          account.
        </Note>
      </div>
      <p className="mt-6 text-[13px]">
        <Link className="font-semibold text-[var(--primary)]" href="/auth/login">Back to sign in</Link>
      </p>
    </div>
  )
}
