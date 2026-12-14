import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SinglePrivacyControl } from '@/components/settings/single-privacy-control'

export const metadata = { title: 'Groups' }
export const dynamic = 'force-dynamic'

export default async function PrivacyGroupsPage() {
  const auth = await requireUser('/app/settings/privacy/groups')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="Groups" description="Who can add you to groups" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <SinglePrivacyControl field="groups" value={privacy.groups} />
        <Note>Changes apply immediately to every client reading your profile.</Note>
      </div>
    </Page>
  )
}
