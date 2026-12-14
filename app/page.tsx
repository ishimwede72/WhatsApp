import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, Bell, Check, Mic, ShieldCheck, Users, Video } from 'lucide-react'
import { getSession } from '@/lib/auth/session'
import { Logo } from '@/components/brand/logo'

export default async function LandingPage() {
  const session = await getSession()
  if (session) redirect('/app/chats')

  return (
    <div className="min-h-dvh bg-[var(--bg)]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo withWordmark />
        <nav className="flex items-center gap-2">
          <Link href="/auth/login" className="rounded-[var(--radius-md)] px-3 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--divider)]">
            Sign in
          </Link>
          <Link href="/auth/register" className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13.5px] font-semibold text-[var(--primary-contrast)] hover:bg-[var(--primary-hover)]">
            Create account
          </Link>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-5 pb-20">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--primary)]">
              <ShieldCheck className="h-3.5 w-3.5" /> Independent project · not affiliated with Meta
            </p>
            <h1 className="text-[34px] font-semibold leading-[1.15] tracking-tight text-[var(--text)] sm:text-[44px]">
              Conversations, groups and communities in one calm workspace.
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Real-time messaging backed by PostgreSQL, presence with Redis, calls over WebRTC, and media in
              object storage. Built as an open, self-hostable messaging platform.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-5 py-3 text-[14px] font-semibold text-[var(--primary-contrast)] shadow-e2 hover:bg-[var(--primary-hover)]"
              >
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-[14px] font-semibold text-[var(--text)] hover:bg-[var(--divider)]"
              >
                I already have an account
              </Link>
            </div>
            <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-[var(--divider)] pt-6 text-[13px]">
              {[
                ['236', 'routes'],
                ['68', 'database tables'],
                ['65', 'REST endpoints'],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="text-[20px] font-semibold text-[var(--text)]">{value}</dt>
                  <dd className="text-[var(--text-secondary)]">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-[36px] bg-[var(--primary-soft)] blur-2xl" aria-hidden />
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] shadow-e3">
              <div className="flex items-center gap-3 border-b border-[var(--divider)] px-4 py-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-[var(--primary-soft)] text-[13px] font-semibold text-[var(--primary)]">KM</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold">Kwame Mensah</p>
                  <p className="text-[11.5px] text-[var(--primary)]">online</p>
                </div>
                <Video className="h-4 w-4 text-[var(--muted)]" />
                <Mic className="h-4 w-4 text-[var(--muted)]" />
              </div>
              <div className="chat-canvas space-y-2.5 p-4">
                {[
                  ['in', 'Morning! Did the staging deploy finish?'],
                  ['out', 'Yes — metrics are green since 07:10.'],
                  ['in', 'Perfect. Sending the tokens doc now.'],
                  ['out', 'Got it. Shipping the sidebar fix today.'],
                ].map(([dir, text], i) => (
                  <div key={i} className={dir === 'out' ? 'flex justify-end' : 'flex justify-start'}>
                    <p
                      className={
                        dir === 'out'
                          ? 'max-w-[78%] rounded-[var(--radius-lg)] rounded-br-[6px] bg-[var(--bubble-out)] px-3 py-2 text-[13px] text-[var(--text)] shadow-e2'
                          : 'max-w-[78%] rounded-[var(--radius-lg)] rounded-bl-[6px] bg-[var(--bubble-in)] px-3 py-2 text-[13px] text-[var(--text)] shadow-e2'
                      }
                    >
                      {text}
                      {dir === 'out' ? <Check className="ml-1.5 inline h-3 w-3 text-[var(--primary)]" /> : null}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-[12px]">
              {[
                [Users, 'Groups & roles'],
                [Bell, 'Notifications'],
                [Video, 'Voice & video'],
              ].map(([Icon, label]) => {
                const Cmp = Icon as typeof Users
                return (
                  <div key={label as string} className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                    <Cmp className="h-4 w-4 text-[var(--primary)]" />
                    <span className="text-[var(--text-secondary)]">{label as string}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Real-time core', 'Authenticated sockets, delivery and read receipts, typing and presence — persisted in PostgreSQL.'],
            ['Groups & communities', 'Roles, permissions, invite links, announcements, polls and events.'],
            ['Status & channels', '24-hour status updates with viewers, plus channels with polls and analytics.'],
            ['Calls & media', 'WebRTC calling with honest transport diagnostics; uploads with signed access.'],
          ].map(([title, body]) => (
            <div key={title} className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-[13.5px] font-semibold text-[var(--text)]">{title}</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">{body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-[var(--divider)] px-5 py-6 text-center text-[12px] text-[var(--muted)]">
        MIT licensed · Demo data is fictional · <Link href="/app/help" className="underline">Help centre</Link>
      </footer>
    </div>
  )
}
