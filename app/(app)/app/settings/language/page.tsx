import { requireUser } from '@/lib/auth/session'
import { getPreferences } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { LanguageForm } from '@/components/settings/language-form'

export const metadata = { title: 'Language' }
export const dynamic = 'force-dynamic'

const LANGUAGES = [
  { value: 'en', label: 'English', available: true },
  { value: 'rw', label: 'Kinyarwanda', available: false },
  { value: 'fr', label: 'Français', available: false },
  { value: 'sw', label: 'Kiswahili', available: false },
]

export default async function LanguageSettingsPage() {
  const auth = await requireUser('/app/settings/language')
  const preferences = await getPreferences(auth.userId)
  return (
    <Page title="Language" description="Interface language" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <LanguageForm current={preferences.locale} options={LANGUAGES} />
        <Note>Only English has complete translations today. Choosing another language stores the preference but the interface stays in English until those strings land.</Note>
      </div>
    </Page>
  )
}
