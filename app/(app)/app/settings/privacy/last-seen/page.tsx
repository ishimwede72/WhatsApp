import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SinglePrivacyControl } from '@/components/settings/single-privacy-control'

export const metadata = { title: 'Last seen & online' }
export const dynamic = 'force-dynamic'

export default async function PrivacyLastSeenPage() {
  const auth = await requireUser('/app/settings/privacy/last-seen')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="Last seen & online" description="Who can see when you were last online" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <SinglePrivacyControl field="lastSeen" value={privacy.lastSeen} />
        <Note>Changes apply immediately to every client reading your profile.</Note>
      </div>
    </Page>
  )
}
