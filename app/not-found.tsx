import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

export const metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--bg)] px-5">
      <div className="w-full max-w-md text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-6 text-[22px] font-semibold tracking-[-0.01em]">This page does not exist</h1>
        <p className="mt-2 text-[13.5px] text-[var(--text-secondary)]">
          The link may be old, or the chat, message or file may have been removed.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/app/chats" className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]">Back to chats</Link>
          <Link href="/app/search" className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-[13px] font-semibold">Search</Link>
        </div>
      </div>
    </main>
  )
}
