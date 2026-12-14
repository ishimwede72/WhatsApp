import { requireUser } from '@/lib/auth/session'
import { OnboardingProfileForm } from '@/components/onboarding/profile-form'

export const metadata = { title: 'Your profile' }

export default async function OnboardingProfilePage() {
  const auth = await requireUser('/onboarding/profile')
  return (
    <div className="pt-4">
      <h1 className="text-[22px] font-semibold tracking-tight">What should people call you?</h1>
      <p className="mt-1.5 mb-5 text-[13.5px] text-[var(--text-secondary)]">
        Your name and about text are visible to people you message.
      </p>
      <OnboardingProfileForm initialName={auth.user.name} initialAbout={auth.user.about ?? ''} />
    </div>
  )
}
