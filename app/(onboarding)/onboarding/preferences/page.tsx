import { requireUser } from '@/lib/auth/session'
import { getPreferences, getPrivacySettings } from '@/lib/services/settings'
import { OnboardingPreferencesStep } from '@/components/onboarding/preferences-step'

export const metadata = { title: 'Preferences' }

export default async function OnboardingPreferencesPage() {
  const auth = await requireUser('/onboarding/preferences')
  const [preferences, privacy] = await Promise.all([getPreferences(auth.userId), getPrivacySettings(auth.userId)])
  return (
    <div className="pt-4">
      <h1 className="text-[22px] font-semibold tracking-tight">Make it yours</h1>
      <p className="mt-1.5 mb-5 text-[13.5px] text-[var(--text-secondary)]">These defaults are saved to your account.</p>
      <OnboardingPreferencesStep preferences={preferences} privacy={privacy} />
    </div>
  )
}
