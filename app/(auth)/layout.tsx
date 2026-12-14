import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--cream)]">
      {/* WhatsApp Web's entry screen is a cream page with a centred white card. */}
      <header className="flex h-[72px] items-center justify-center px-6 sm:justify-between sm:px-10">
        <Link href="/" aria-label="WhatsApp Messenger home" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#25d366] text-white">
            <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="currentColor" aria-hidden>
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z" />
              <path d="M16.5 14.1c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.1-.2 0-.4.1-.5l.6-.7c.1-.2.1-.3 0-.5l-.7-1.6c-.1-.3-.3-.3-.5-.3h-.5c-.2 0-.4.1-.6.3-.6.6-.9 1.3-.9 2.1 0 1.6 1.2 3.3 2.6 4.3 1.7 1.3 3.4 1.6 4.4 1.3.6-.2 1.1-.6 1.3-1.2.1-.4.1-.7.1-.8 0-.1-.2-.2-.4-.3Z" />
            </svg>
          </span>
          <span className="text-[19px] font-medium text-[#111b21]">WhatsApp</span>
        </Link>
        <nav className="hidden items-center gap-5 text-[14px] text-[#3b4a54] sm:flex">
          <Link href="/auth/login" className="hover:underline">
            Log in
          </Link>
          <Link
            href="/auth/register"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#25d366] px-4 py-1.5 font-medium text-[#111b21]"
          >
            Get started
          </Link>
        </nav>
      </header>

      <main id="main" className="flex flex-col items-center px-4 pb-12">
        <div className="w-full max-w-[1050px]">
          <div className="rounded-[22px] bg-white px-6 py-7 shadow-[0_1px_2px_rgba(11,20,26,0.08)] sm:px-10 sm:py-9">
            <div className="grid gap-8 md:grid-cols-[1fr_minmax(0,420px)] md:gap-12">
              <div className="min-w-0">{children}</div>
              <aside className="hidden border-l border-[#e9edef] pl-12 md:block">
                <div className="flex h-full flex-col justify-center">
                  <svg viewBox="0 0 240 200" className="w-full max-w-[240px]" role="img" aria-label="Chats on phone and desktop">
                    <rect x="8" y="14" width="104" height="172" rx="14" fill="none" stroke="#d1d7db" strokeWidth="2" />
                    <rect x="18" y="34" width="84" height="7" rx="3.5" fill="#e9edef" />
                    <rect x="18" y="48" width="60" height="6" rx="3" fill="#f0f2f5" />
                    <rect x="18" y="66" width="78" height="26" rx="6" fill="#e7fce3" />
                    <rect x="26" y="74" width="58" height="4" rx="2" fill="#25d366" opacity="0.5" />
                    <rect x="26" y="82" width="40" height="4" rx="2" fill="#25d366" opacity="0.3" />
                    <rect x="44" y="102" width="58" height="24" rx="6" fill="#fff" stroke="#e9edef" />
                    <rect x="52" y="110" width="42" height="4" rx="2" fill="#d1d7db" />
                    <rect x="52" y="118" width="28" height="3" rx="1.5" fill="#e9edef" />
                    <rect x="82" y="140" width="150" height="48" rx="9" fill="#fff" stroke="#d1d7db" strokeWidth="2" />
                    <rect x="94" y="152" width="62" height="6" rx="3" fill="#e9edef" />
                    <rect x="94" y="166" width="96" height="5" rx="2.5" fill="#f0f2f5" />
                    <circle cx="196" cy="122" r="20" fill="#e7fce3" />
                    <circle cx="196" cy="122" r="12" fill="#25d366" />
                    <path d="M191 122l3.5 3.5 6.5-6.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </svg>
                  <h2 className="mt-7 text-[20px] font-normal leading-snug text-[#111b21]">
                    Message privately with WhatsApp Messenger
                  </h2>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#667781]">
                    Chats, groups, status, channels and calls — delivered in real time and stored in your own
                    PostgreSQL database.
                  </p>
                  <ul className="mt-4 space-y-2 text-[13.5px] text-[#3b4a54]">
                    {['Delivery and read receipts', 'Search every conversation', 'Revocable linked devices'].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#25d366]" aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          </div>

          <p className="mt-8 text-center text-[13px] text-[#8696a0]">
            Independent project · not affiliated with Meta ·{' '}
            <Link href="/app/help/privacy" className="underline">
              Privacy
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
