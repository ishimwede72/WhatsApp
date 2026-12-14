import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getNotificationPreferences } from '@/lib/services/settings'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge } from '@/components/ui'
import { NotificationPreferencesForm } from '@/components/settings/notification-preferences-form'

export const metadata = { title: 'Notifications' }
export const dynamic = 'force-dynamic'

export default async function NotificationsSettingsPage() {
  const auth = await requireUser('/app/settings/notifications')
  const prefs = await getNotificationPreferences(auth.userId)
  return (
    <Page title="Notifications" description="What alerts you and how much they show" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <NotificationPreferencesForm initial={prefs} />
        <Panel title="Detail pages">
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {[
              ['/app/settings/notifications/messages', 'Message notifications'],
              ['/app/settings/notifications/groups', 'Group notifications'],
              ['/app/settings/notifications/sounds', 'Sounds'],
              ['/app/settings/notifications/desktop', 'Desktop notifications'],
              ['/app/settings/notifications/previews', 'Message previews'],
            ].map(([href, label]) => (
              <li key={href} className="py-2"><Link className="font-medium text-[var(--primary)]" href={href}>{label}</Link></li>
            ))}
          </ul>
        </Panel>
        <Note>
          Desktop notifications require browser permission and a service worker; this build can render the settings but does
          not register a push service. In-app notifications are delivered over the websocket.
          <span className="ml-1"><Badge tone="warning">push: not configured</Badge></span>
        </Note>
      </div>
    </Page>
  )
}
