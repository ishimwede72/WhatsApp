import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, Link2, LogIn, UserPlus } from 'lucide-react'
import { getSession } from '@/lib/auth/session'

export const metadata = { title: 'Welcome' }

export default async function WelcomePage() {
  if (await getSession()) redirect('/app/chats')
  const options = [
    { href: '/auth/login', icon: LogIn, title: 'Sign in', body: 'Continue with the email or phone number on your account.' },
    { href: '/auth/register', icon: UserPlus, title: 'Create an account', body: 'Start fresh with a display name and a strong password.' },
    { href: '/auth/device-link', icon: Link2, title: 'Link a device', body: 'Pair this browser by scanning a QR code from a device already signed in.' },
  ]
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">Choose how you want to continue.</p>
      </div>
      <div className="space-y-2.5">
        {options.map(({ href, icon: Icon, title, body }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--primary)]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="flex items-center justify-between text-[14px] font-semibold text-[var(--text)]">
                {title}
                <ArrowRight className="h-4 w-4 text-[var(--muted)] transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
              <span className="mt-0.5 block text-[12.5px] text-[var(--text-secondary)]">{body}</span>
            </span>
          </Link>
        ))}
      </div>
      <p className="text-[11.5px] leading-relaxed text-[var(--muted)]">
        By continuing you agree to the acceptable-use rules for this demo environment. Demo accounts use fictional
        people; do not enter real personal data.
      </p>
    </div>
  )
}
