import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { completeOnboarding, getProfileCompletion } from '@/lib/services/users'
import { Note } from '@/components/layout/page'

export const metadata = { title: 'You are all set' }

export default async function OnboardingCompletePage() {
  const auth = await requireUser('/onboarding/complete')
  if (!auth.user.onboardedAt) await completeOnboarding(auth.userId)
  const completion = await getProfileCompletion(auth.userId)
  return (
    <div className="pt-8 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[var(--success)]/12 text-[var(--success)]">
        <CheckCircle2 className="h-8 w-8" aria-hidden />
      </div>
      <h1 className="mt-4 text-[24px] font-semibold tracking-tight">You are all set</h1>
      <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] text-[var(--text-secondary)]">
        {completion.hasAvatar ? 'Your profile is complete.' : 'You can add a profile photo later — people will see your initials for now.'}
      </p>
      <div className="mt-6 text-left">
        <Note>
          Onboarding is marked complete for this account, so you will not be sent back here. Revisit any step from
          Settings.
        </Note>
      </div>
      <Link href="/app/chats" className="mt-6 inline-flex rounded-[var(--radius-md)] bg-[var(--primary)] px-5 py-2.5 text-[13.5px] font-semibold text-[var(--primary-contrast)]">
        Open WhatsApp
      </Link>
    </div>
  )
}
