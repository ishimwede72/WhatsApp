import { requireUser } from '@/lib/auth/session'
import { OnboardingAvatarForm } from '@/components/onboarding/avatar-form'

export const metadata = { title: 'Profile photo' }

export default async function OnboardingAvatarPage() {
  const auth = await requireUser('/onboarding/avatar')
  return (
    <div className="pt-4">
      <h1 className="text-[22px] font-semibold tracking-tight">Add a profile photo</h1>
      <p className="mt-1.5 mb-5 text-[13.5px] text-[var(--text-secondary)]">
        Photos are private to your account and can be limited in Settings → Privacy.
      </p>
      <OnboardingAvatarForm name={auth.user.name} avatarUrl={auth.user.avatarUrl} />
    </div>
  )
}
