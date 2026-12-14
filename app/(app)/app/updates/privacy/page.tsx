import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { StatusPrivacyForm } from '@/components/status/status-privacy-form'
import { Page, Note } from '@/components/layout/page'

export const metadata = { title: 'Status privacy' }

export default async function StatusPrivacyPage() {
  const auth = await requireUser('/app/updates/privacy')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="Status privacy" description="Who can see the statuses you post" back={{ href: '/app/updates', label: 'updates' }}>
      <div className="space-y-4">
        <StatusPrivacyForm initial={privacy.status} />
        <Note>Changing this affects new statuses only. Already-published audience choices are preserved per status.</Note>
      </div>
    </Page>
  )
}
