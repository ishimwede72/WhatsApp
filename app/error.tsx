'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Surfaced in the browser console only; the server logs the same digest.
    console.error('[app] render error', error)
  }, [error])

  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--bg)] px-5">
      <div className="w-full max-w-md text-center">
        <h1 className="text-[22px] font-semibold tracking-[-0.01em]">Something went wrong</h1>
        <p className="mt-2 text-[13.5px] text-[var(--text-secondary)]">
          The screen failed to render. You can retry — if it keeps failing, the reference below helps us trace it.
        </p>
        {error.digest ? <p className="mt-2 font-mono text-[11.5px] text-[var(--muted)]">ref: {error.digest}</p> : null}
        <div className="mt-5 flex justify-center gap-2">
          <button onClick={reset} className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]">Try again</button>
          <Link href="/app/chats" className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-[13px] font-semibold">Back to chats</Link>
        </div>
      </div>
    </main>
  )
}
