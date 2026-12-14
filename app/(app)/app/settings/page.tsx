import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getNotificationPreferences, getPreferences, getPrivacySettings } from '@/lib/services/settings'
import { storageSummary } from '@/lib/services/media'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import { SettingsThemeControl } from '@/components/settings/settings-theme-control'

export const metadata = { title: 'Settings' }
export const dynamic = 'force-dynamic'

const GROUPS: { title: string; items: { href: string; label: string; hint: string }[] }[] = [
  {
    title: 'Account',
    items: [
      { href: '/app/settings/account', label: 'Account & data', hint: 'Export, delete, storage' },
      { href: '/app/profile', label: 'Profile', hint: 'Name, photo, about' },
      { href: '/app/settings/privacy', label: 'Privacy', hint: 'Last seen, read receipts, blocked' },
      { href: '/app/settings/security', label: 'Security', hint: 'Two-step, sessions, devices' },
    ],
  },
  {
    title: 'Appearance & chats',
    items: [
      { href: '/app/settings/chats', label: 'Chat settings', hint: 'Theme, wallpaper, font, media' },
      { href: '/app/settings/accessibility', label: 'Accessibility', hint: 'Motion, contrast, font size' },
      { href: '/app/settings/language', label: 'Language', hint: 'Interface language' },
      { href: '/app/settings/notifications', label: 'Notifications', hint: 'Messages, groups, sounds' },
    ],
  },
  {
    title: 'Storage & help',
    items: [
      { href: '/app/settings/storage', label: 'Storage', hint: 'Usage and large files' },
      { href: '/app/settings/help', label: 'Help', hint: 'Guides and support' },
      { href: '/app/settings/about', label: 'About', hint: 'Version and build info' },
    ],
  },
]

export default async function SettingsPage() {
  const auth = await requireUser('/app/settings')
  const [preferences, privacy, notifications, storage] = await Promise.all([
    getPreferences(auth.userId),
    getPrivacySettings(auth.userId),
    getNotificationPreferences(auth.userId),
    storageSummary(auth.userId),
  ])

  return (
    <Page title="Settings" description="Everything about your account and this app">
      <div className="space-y-4">
        <Panel title="Quick appearance">
          <SettingsThemeControl theme={preferences.theme} density={preferences.density} fontScale={preferences.fontScale} />
        </Panel>

        <Panel title="At a glance">
          <ul className="grid gap-1.5 text-[12.5px] text-[var(--text-secondary)]">
            <li className="flex justify-between gap-2"><span>Read receipts</span><Badge tone={privacy.readReceipts ? 'success' : 'neutral'}>{privacy.readReceipts ? 'on' : 'off'}</Badge></li>
            <li className="flex justify-between gap-2"><span>Status audience default</span><Badge tone="neutral">{privacy.status}</Badge></li>
            <li className="flex justify-between gap-2"><span>Notification previews</span><Badge tone="neutral">{String(notifications.previews)}</Badge></li>
            <li className="flex justify-between gap-2">
              <span>Storage used</span>
              <span className="tabular-nums">{formatBytes(storage.reduce((sum, item) => sum + item.bytes, 0))} across {storage.reduce((sum, item) => sum + item.count, 0)} files</span>
            </li>
          </ul>
        </Panel>

        {GROUPS.map((group) => (
          <Panel key={group.title} title={group.title}>
            <ul className="divide-y divide-[var(--divider)]">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="block text-[13.5px] font-medium">{item.label}</span>
                      <span className="block text-[11.5px] text-[var(--muted)]">{item.hint}</span>
                    </span>
                    <span aria-hidden className="text-[var(--muted)]">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
        <Note>Settings marked “saved to your account” are stored server-side; interface-only preferences are also mirrored in local storage so they apply before the first request.</Note>
      </div>
    </Page>
  )
}
