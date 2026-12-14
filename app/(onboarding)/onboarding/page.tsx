import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getProfileCompletion } from '@/lib/services/users'
import { Panel, Note } from '@/components/layout/page'

export const metadata = { title: 'Set up your account' }

export default async function OnboardingEntryPage() {
  const auth = await requireUser('/onboarding')
  if (auth.user.onboardedAt) redirect('/app/chats')
  const completion = await getProfileCompletion(auth.userId)
  const nextStep = !completion.hasName ? '/onboarding/profile' : !completion.hasAvatar ? '/onboarding/avatar' : '/onboarding/contacts'
  return (
    <div className="space-y-5 pt-4">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">Welcome, {auth.user.name.split(' ')[0]}</h1>
        <p className="mt-1.5 text-[13.5px] text-[var(--text-secondary)]">
          Three short steps and you are ready. You can change any of this later in Settings.
        </p>
      </div>
      <Panel title="Progress">
        <ol className="space-y-2 text-[13px]">
          <li className="flex items-center justify-between"><span>Display name</span><span className={completion.hasName ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'}>{completion.hasName ? 'done' : 'needed'}</span></li>
          <li className="flex items-center justify-between"><span>Profile photo</span><span className={completion.hasAvatar ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'}>{completion.hasAvatar ? 'done' : 'optional'}</span></li>
          <li className="flex items-center justify-between"><span>Find people</span><span className="text-[var(--text-muted)]">{completion.contactCount} saved</span></li>
        </ol>
      </Panel>
      <Note>You can skip any step with “Set this up later”. Skipping is recorded, not silently ignored.</Note>
      <div className="flex flex-wrap gap-2">
        <Link href={nextStep} className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--primary-contrast)]">
          Continue
        </Link>
        <Link href="/onboarding/complete" className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[13.5px] font-semibold">
          Set this up later
        </Link>
      </div>
    </div>
  )
}
