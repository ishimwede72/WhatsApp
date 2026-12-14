import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listDevices } from '@/lib/services/auth'
import { Page, Panel } from '@/components/layout/page'
import { Badge } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Devices' }
export const dynamic = 'force-dynamic'

export default async function SecurityDevicesPage() {
  const auth = await requireUser('/app/settings/security/devices')
  const devices = await listDevices(auth.userId)
  return (
    <Page title="Devices" description={`${devices.length} linked`} back={{ href: '/app/settings/security', label: 'security' }} action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/profile/devices/link">Link</Link>}>
      <Panel title="Your devices">
        <ul className="divide-y divide-[var(--divider)]">
          {devices.map((device) => (
            <li key={device.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <Link className="block truncate text-[13.5px] font-medium" href={`/app/profile/devices/${device.id}`}>{device.name}</Link>
                <p className="text-[11.5px] text-[var(--muted)]">{device.platform} · last active {formatDateTime(device.lastSeenAt)}</p>
              </div>
              <Badge tone={device.trusted ? 'success' : 'neutral'}>{device.trusted ? 'trusted' : 'unverified'}</Badge>
            </li>
          ))}
          {devices.length === 0 ? <li className="py-3 text-[13px] text-[var(--text-secondary)]">No devices recorded.</li> : null}
        </ul>
      </Panel>
    </Page>
  )
}
