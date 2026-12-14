import { requireUser } from '@/lib/auth/session'
import { getPreferences } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { AccessibilityForm } from '@/components/settings/accessibility-form'

export const metadata = { title: 'Accessibility' }
export const dynamic = 'force-dynamic'

export default async function AccessibilitySettingsPage() {
  const auth = await requireUser('/app/settings/accessibility')
  const preferences = await getPreferences(auth.userId)
  return (
    <Page title="Accessibility" description="Make the app easier to use" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <AccessibilityForm preferences={preferences} />
        <Note>The app ships a visible skip-to-content link, focus outlines that never disappear, and ARIA roles on custom controls such as switches and tabs.</Note>
      </div>
    </Page>
  )
}
