import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SinglePrivacyControl } from '@/components/settings/single-privacy-control'

export const metadata = { title: 'Online status' }
export const dynamic = 'force-dynamic'

export default async function PrivacyOnlinePage() {
  const auth = await requireUser('/app/settings/privacy/online')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="Online status" description="Whether others see you as online" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <SinglePrivacyControl field="online" value={privacy.online} />
        <Note>Changes apply immediately to every client reading your profile.</Note>
      </div>
    </Page>
  )
}
