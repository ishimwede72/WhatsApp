import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SinglePrivacyControl } from '@/components/settings/single-privacy-control'

export const metadata = { title: 'Profile photo' }
export const dynamic = 'force-dynamic'

export default async function PrivacyProfilePhotoPage() {
  const auth = await requireUser('/app/settings/privacy/profile-photo')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="Profile photo" description="Who sees your photo" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <SinglePrivacyControl field="profilePhoto" value={privacy.profilePhoto} />
        <Note>Changes apply immediately to every client reading your profile.</Note>
      </div>
    </Page>
  )
}
