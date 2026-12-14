import { requireUser } from '@/lib/auth/session'
import { searchUsers } from '@/lib/services/users'
import { OnboardingContactsStep } from '@/components/onboarding/contacts-step'

export const metadata = { title: 'Find people' }

export default async function OnboardingContactsPage() {
  const auth = await requireUser('/onboarding/contacts')
  const suggestions = await searchUsers(auth.userId, '', 12)
  return (
    <div className="pt-4">
      <h1 className="text-[22px] font-semibold tracking-tight">Find people you know</h1>
      <p className="mt-1.5 mb-5 text-[13.5px] text-[var(--text-secondary)]">
        We only suggest accounts that already exist here — no address book is uploaded.
      </p>
      <OnboardingContactsStep suggestions={suggestions} />
    </div>
  )
}
