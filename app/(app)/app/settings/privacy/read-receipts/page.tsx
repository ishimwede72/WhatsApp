import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { Page, Note } from '@/components/layout/page'
import { SinglePrivacyControl } from '@/components/settings/single-privacy-control'

export const metadata = { title: 'Read receipts' }
export const dynamic = 'force-dynamic'

export default async function PrivacyReadReceiptsPage() {
  const auth = await requireUser('/app/settings/privacy/read-receipts')
  const privacy = await getPrivacySettings(auth.userId)
  return (
    <Page title="Read receipts" description="If off, you also stop seeing other receipts" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <SinglePrivacyControl field="readReceipts" value={privacy.readReceipts} />
        <Note>Changes apply immediately to every client reading your profile.</Note>
      </div>
    </Page>
  )
}
