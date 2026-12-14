import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getPreferences } from '@/lib/services/settings'
import { Page, Panel, Note } from '@/components/layout/page'
import { SettingsThemeControl } from '@/components/settings/settings-theme-control'

export const metadata = { title: 'Chat settings' }
export const dynamic = 'force-dynamic'

export default async function ChatSettingsPage() {
  const auth = await requireUser('/app/settings/chats')
  const preferences = await getPreferences(auth.userId)
  return (
    <Page title="Chat settings" description="Appearance and behaviour of chats" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <Panel title="Appearance">
          <SettingsThemeControl theme={preferences.theme} density={preferences.density} fontScale={preferences.fontScale} />
        </Panel>
        <Panel title="More">
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/chats/wallpaper">Wallpaper</Link></li>
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/chats/font">Font and text size</Link></li>
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/chats/keyboard-shortcuts">Keyboard shortcuts</Link></li>
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/chats/media">Media auto-download</Link></li>
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/chats/theme">Per-chat themes</Link></li>
          </ul>
        </Panel>
        <Note>Per-chat themes are stored in conversation settings, so they follow you to other sessions.</Note>
      </div>
    </Page>
  )
}
