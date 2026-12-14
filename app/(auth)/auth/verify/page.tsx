import Link from 'next/link'
import { Mail, Smartphone } from 'lucide-react'
import { Rows, Row, Note } from '@/components/layout/page'
import { getSession } from '@/lib/auth/session'

export const metadata = { title: 'Verify your account' }

export default async function VerifyHubPage() {
  const session = await getSession()
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-[24px] font-semibold tracking-tight">Verify your account</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        {session
          ? 'Confirm the email address or phone number attached to your account. Codes expire after 10 minutes.'
          : 'Choose the channel you want to verify. Sign in first if you are not signed in on this device.'}
      </p>
      <div className="mt-5">
        <Rows>
          <Row icon={<Mail className="h-4 w-4" aria-hidden />} title="Verify email" description={session?.user.email ?? 'Email channel'} href="/auth/verify/email" />
          <Row icon={<Smartphone className="h-4 w-4" aria-hidden />} title="Verify phone" description={session?.user.phone ?? 'SMS channel'} href="/auth/verify/phone" />
        </Rows>
      </div>
      <div className="mt-4">
        <Note>
          Codes are delivered by the configured mail driver. In development they land in the local outbox and are also
          returned by <code>POST /api/auth/verify</code> when <code>MAIL_DRIVER=outbox</code>.
        </Note>
      </div>
      <p className="mt-6 text-[13px] text-[var(--text-secondary)]">
        Already verified? <Link className="font-semibold text-[var(--primary)]" href="/app/chats">Go to your chats</Link>
      </p>
    </div>
  )
}
