import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

export const metadata = { title: 'You are offline' }

export default function Page() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--bg)] px-5">
      <div className="w-full max-w-md text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-6 text-[22px] font-semibold tracking-[-0.01em]">You are offline</h1>
        <p className="mt-2 text-[13.5px] text-[var(--text-secondary)]">Check your network connection. Messages you send while offline stay in this tab and retry when the connection returns.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/app/chats" className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]">Back to chats</Link>
          <Link href="/app/help/contact" className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-[13px] font-semibold">Contact support</Link>
        </div>
      </div>
    </main>
  )
}
