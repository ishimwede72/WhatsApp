'use client'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100dvh', display: 'grid', placeItems: 'center', fontFamily: 'system-ui, sans-serif', background: '#F3F5F4', color: '#0C1110' }}>
        <div style={{ maxWidth: 420, padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>The app could not start</h1>
          <p style={{ fontSize: 14, color: '#4B5B55' }}>
            A fatal error occurred before the layout could render. Reloading usually fixes it.
          </p>
          {error.digest ? <p style={{ fontSize: 12, color: '#7A8B84' }}>ref: {error.digest}</p> : null}
          <button onClick={reset} style={{ marginTop: 16, padding: '8px 16px', borderRadius: 8, border: 0, background: '#0E7A5F', color: '#fff', fontWeight: 600 }}>
            Reload
          </button>
        </div>
      </body>
    </html>
  )
}
