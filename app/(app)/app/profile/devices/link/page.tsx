import { requireUser } from '@/lib/auth/session'
import { DeviceLinkPanel } from '@/components/auth/device-link-panel'
import { Page, Note } from '@/components/layout/page'

export const metadata = { title: 'Link a device' }

export default async function LinkDevicePage() {
  await requireUser('/app/profile/devices/link')
  return (
    <Page title="Link a device" description="Approve a pairing code from another browser" back={{ href: '/app/profile/devices', label: 'devices' }}>
      <div className="space-y-4">
        <DeviceLinkPanel initialTab="scan" />
        <Note>Approving a code creates a new session. You can revoke it from the devices list at any time.</Note>
      </div>
    </Page>
  )
}
