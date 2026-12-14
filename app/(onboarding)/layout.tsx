import { requireUser } from '@/lib/auth/session'
import { Logo } from '@/components/brand/logo'

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  await requireUser('/onboarding')
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)]">
      <header className="flex items-center justify-between px-5 py-4">
        <Logo />
        <span className="text-[11.5px] font-medium uppercase tracking-wide text-[var(--muted)]">Account setup</span>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-5 pb-16">{children}</main>
    </div>
  )
}
