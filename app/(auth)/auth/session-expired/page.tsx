import Link from 'next/link'
import { Clock } from 'lucide-react'
import { Note } from '@/components/layout/page'

export const metadata = { title: 'Session expired' }

export default async function SessionExpiredPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const target = next && next.startsWith('/app') ? next : '/app/chats'
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
        <Clock className="h-6 w-6" aria-hidden />
      </div>
      <h1 className="mt-4 text-[22px] font-semibold tracking-tight">Your session expired</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        For safety we sign you out after a period of inactivity. Your messages are safe and nothing was lost.
      </p>
      <Link
        href={`/auth/login?next=${encodeURIComponent(target)}`}
        className="mt-6 inline-flex rounded-[var(--radius-md)] bg-[var(--primary)] px-5 py-2.5 text-[13.5px] font-semibold text-[var(--primary-contrast)]"
      >
        Sign in again
      </Link>
      <div className="mt-6 text-left">
        <Note>Signing in again returns you to the screen you were on.</Note>
      </div>
    </div>
  )
}
