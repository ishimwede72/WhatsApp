import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SinglePrivacyControl } from '@/components/settings/single-privacy-control'

export const metadata = { title: 'About' }
export const dynamic = 'force-dynamic'

export default async function PrivacyAboutPage() {
  const auth = await requireUser('/app/settings/privacy/about')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="About" description="Who sees your about line" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <SinglePrivacyControl field="about" value={privacy.about} />
        <Note>Changes apply immediately to every client reading your profile.</Note>
      </div>
    </Page>
  )
}
