import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { listDevices } from '@/lib/services/auth'
import { Page, Panel, Note } from '@/components/layout/page'
import { DeviceRevokeButton } from '@/components/settings/device-revoke-button'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Device' }
export const dynamic = 'force-dynamic'

export default async function DeviceDetailPage({ params }: { params: Promise<{ deviceId: string }> }) {
  const { deviceId } = await params
  const auth = await requireUser(`/app/profile/devices/${deviceId}`)
  const devices = await listDevices(auth.userId)
  const device = devices.find((d) => d.id === deviceId)
  if (!device) notFound()
  return (
    <Page title={device.name} description={device.platform} back={{ href: '/app/profile/devices', label: 'devices' }}>
      <div className="space-y-4">
        <Panel title="Details">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Platform</dt><dd>{device.platform}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Browser</dt><dd>{device.browser ?? 'unknown'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Last active</dt><dd>{formatDateTime(device.lastSeenAt)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">First seen</dt><dd>{formatDateTime(device.firstSeenAt)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Trusted</dt><dd>{device.trusted ? 'yes' : 'no'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">IP</dt><dd>{device.ip ?? 'unknown'}</dd></div>
          </dl>
        </Panel>
        <DeviceRevokeButton deviceId={deviceId} />
        <Note>Revoking a device signs out every session tied to it immediately.</Note>
      </div>
    </Page>
  )
}
