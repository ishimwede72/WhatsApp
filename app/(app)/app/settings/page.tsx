import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getNotificationPreferences, getPreferences, getPrivacySettings } from '@/lib/services/settings'
import { storageSummary } from '@/lib/services/media'
import { ChevronRight, QrCode } from 'lucide-react'
import { Page, Note } from '@/components/layout/page'
import { Avatar } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import { SettingsThemeControl } from '@/components/settings/settings-theme-control'
import { findUserById } from '@/lib/services/users'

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
  const [preferences, privacy, notifications, storage, me] = await Promise.all([
    getPreferences(auth.userId),
    getPrivacySettings(auth.userId),
    getNotificationPreferences(auth.userId),
    storageSummary(auth.userId),
    findUserById(auth.userId),
  ])

  return (
    <Page title="Settings">
      {/* WhatsApp profile header: avatar, name, about, then QR shortcut */}
      <Link
        href="/app/profile"
        className="flex items-center gap-4 bg-[var(--surface)] px-4 pb-4 pt-3 transition hover:bg-[var(--bg)] dark:hover:bg-[#202c33]"
      >
        <Avatar name={auth.user.name} src={auth.user.avatarUrl} size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] text-[var(--text)]">{auth.user.name}</span>
          <span className="wa-sub block truncate">{me?.about?.trim() || 'Hey there! I am using WhatsApp Messenger.'}</span>
        </span>
        <QrCode className="h-[22px] w-[22px] shrink-0 text-[var(--text-secondary)]" aria-hidden />
      </Link>

      <section className="border-t border-[var(--divider)] bg-[var(--surface)] px-4 py-3">
        <SettingsThemeControl theme={preferences.theme} density={preferences.density} fontScale={preferences.fontScale} />
      </section>

      <ul className="mt-2 bg-[var(--surface)]" aria-label="At a glance">
        {[
          { label: 'Read receipts', value: privacy.readReceipts ? 'on' : 'off' },
          { label: 'Status audience default', value: privacy.status },
          { label: 'Notification previews', value: String(notifications.previews) },
          {
            label: 'Storage used',
            value: `${formatBytes(storage.reduce((sum, item) => sum + item.bytes, 0))} across ${storage.reduce((sum, item) => sum + item.count, 0)} files`,
          },
        ].map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 border-b border-[var(--divider)] px-4 py-[13px] last:border-b-0">
            <span className="wa-title truncate">{row.label}</span>
            <span className="wa-sub shrink-0 tabular-nums">{row.value}</span>
          </li>
        ))}
      </ul>

      {GROUPS.map((group) => (
        <section key={group.title} className="mt-2">
          <p className="wa-section-label bg-[var(--surface)] px-4 pb-2 pt-3">{group.title}</p>
          <ul className="bg-[var(--surface)]">
            {group.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="wa-listrow">
                  <span className="min-w-0 flex-1">
                    <span className="wa-title block truncate">{item.label}</span>
                    <span className="wa-sub block truncate">{item.hint}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="mt-3 space-y-3 bg-[var(--surface)] px-4 py-4">
        <div className="flex flex-wrap gap-2 text-[14px]">
          {[
            ['/app/settings/account', 'Account & data'],
            ['/app/settings/privacy', 'Privacy'],
            ['/app/settings/security', 'Security'],
            ['/app/settings/notifications', 'Notifications'],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-[7.5px] bg-[var(--bg)] px-3 py-2 font-medium dark:bg-[#182229]">
              {label}
            </Link>
          ))}
        </div>
        <Note>
          Settings marked “saved to your account” are stored server-side; interface-only preferences are also mirrored in
          local storage so they apply before the first request.
        </Note>
      </div>
    </Page>
  )
}
