import Link from 'next/link'
import { CheckCircle2, ShieldAlert } from 'lucide-react'
import { Note } from '@/components/layout/page'

export const metadata = { title: 'Device linked' }

export default function DeviceLinkConfirmPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--success)]/12 text-[var(--success)]">
        <CheckCircle2 className="h-7 w-7" aria-hidden />
      </div>
      <h1 className="mt-4 text-[22px] font-semibold tracking-tight">Device linked</h1>
      <p className="mt-1.5 text-[13.5px] text-[var(--text-secondary)]">
        The new device now has its own session. You can revoke it at any time from Settings → Devices.
      </p>
      <div className="mt-6 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--warning)] bg-[var(--surface)] p-3 text-left text-[12.5px] text-[var(--warning)]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>If you did not start this, revoke the session immediately and change your password.</span>
      </div>
      <div className="mt-4 text-left">
        <Note>Linked devices do not get end-to-end encrypted message history backfill; each session reads its own data.</Note>
      </div>
      <Link href="/app/chats" className="mt-6 inline-flex rounded-[var(--radius-md)] bg-[var(--primary)] px-5 py-2.5 text-[13.5px] font-semibold text-[var(--primary-contrast)]">
        Continue to chats
      </Link>
    </div>
  )
}
