import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[var(--primary)] p-10 text-[var(--primary-contrast)] lg:flex lg:flex-col lg:justify-between">
        <div className="wallpaper-dots absolute inset-0 opacity-60" aria-hidden />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold">
            <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
              <path d="M13 34V21.5c0-4 2.4-7.5 6.2-9.2M35 34V21.5c0-4-2.4-7.5-6.2-9.2" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" />
            </svg>
            Messenger workspace
          </span>
          <h1 className="mt-8 max-w-[24ch] text-[38px] font-semibold leading-[1.1] tracking-tight">
            Every conversation, in one organised place.
          </h1>
          <p className="mt-4 max-w-[40ch] text-[14px] leading-relaxed text-white/85">
            Chats, groups, status updates, channels and calls — persisted in PostgreSQL, delivered in real time
            over authenticated sockets.
          </p>
        </div>
        <ul className="relative space-y-3 text-[13px] text-white/90">
          {[
            'Delivery and read receipts you can trust',
            'Message search across every conversation',
            'Linked devices you can revoke at any time',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </aside>

      <main id="main" className="flex flex-col">
        <header className="flex items-center justify-between px-5 py-4 lg:hidden">
          <Logo withWordmark />
          <Link href="/" className="text-[13px] text-[var(--text-secondary)]">
            Home
          </Link>
        </header>
        <div className="flex flex-1 items-center justify-center px-5 py-8">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>
        <footer className="px-5 py-4 text-center text-[11.5px] text-[var(--muted)]">
          Independent project · not affiliated with Meta ·{' '}
          <Link href="/app/help/privacy" className="underline">
            Privacy
          </Link>
        </footer>
      </main>
    </div>
  )
}
