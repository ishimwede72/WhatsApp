import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SinglePrivacyControl } from '@/components/settings/single-privacy-control'

export const metadata = { title: 'Status' }
export const dynamic = 'force-dynamic'

export default async function PrivacyStatusPage() {
  const auth = await requireUser('/app/settings/privacy/status')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="Status" description="Default audience for new statuses" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <SinglePrivacyControl field="status" value={privacy.status} />
        <Note>Changes apply immediately to every client reading your profile.</Note>
      </div>
    </Page>
  )
}
