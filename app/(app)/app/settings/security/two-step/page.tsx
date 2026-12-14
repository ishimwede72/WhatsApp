import { requireUser } from '@/lib/auth/session'
import { getSecurityOverview } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SecurityPanel } from '@/components/settings/security-panel'
import { getPreferences } from '@/lib/services/settings'

export const metadata = { title: 'Two-step verification' }
export const dynamic = 'force-dynamic'

export default async function TwoStepSettingsPage() {
  const auth = await requireUser('/app/settings/security/two-step')
  const [security, preferences] = await Promise.all([getSecurityOverview(auth.userId), getPreferences(auth.userId)])
  return (
    <Page title="Two-step verification" description="A PIN on top of your password" back={{ href: '/app/settings/security', label: 'security' }}>
      <div className="space-y-4">
        <SecurityPanel security={security} reducedMotion={preferences.reducedMotion} />
        <Note>Turning it on or off requires your current PIN, so a stolen session alone cannot disable it.</Note>
      </div>
    </Page>
  )
}
