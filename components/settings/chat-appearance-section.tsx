import { requireUser } from '@/lib/auth/session'
import { getPreferences } from '@/lib/services/settings'
import { Page, Panel, Note } from '@/components/layout/page'
import { SettingsThemeControl } from './settings-theme-control'
import { MediaAutodownloadForm } from './media-autodownload-form'
import { KeyboardShortcuts } from './keyboard-shortcuts'

const SHORTCUTS = [
  ['/', 'Focus the chat list search'],
  ['Enter', 'Send message (or Shift+Enter newline)'],
  ['Escape', 'Close the open sheet or dialog'],
  ['j / k', 'Move down / up the conversation list'],
]

export async function ChatAppearanceSection({ slug, title, description }: { slug: string; title: string; description: string }) {
  const auth = await requireUser(`/app/settings/chats/${slug}`)
  const preferences = await getPreferences(auth.userId)

  return (
    <Page title={title} description={description} back={{ href: '/app/settings/chats', label: 'chat settings' }}>
      <div className="space-y-4">
        {slug === 'keyboard-shortcuts' ? (
          <Panel title="Shortcuts">
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {SHORTCUTS.map(([keys, action]) => (
                <li key={keys} className="flex items-center justify-between gap-3 py-2">
                  <kbd className="rounded bg-[var(--divider)] px-1.5 py-0.5 font-mono text-[11.5px]">{keys}</kbd>
                  <span className="text-[var(--text-secondary)]">{action}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : slug === 'media' ? (
          <MediaAutodownloadForm initial={preferences.mediaAutodownload} />
        ) : slug === 'wallpaper' ? (
          <Panel title="Wallpaper">
            <p className="text-[13px] text-[var(--text-secondary)]">
              Global wallpaper is chosen per chat from <span className="font-medium">Chat → Chat theme</span>. The chat
              canvas supports a plain background and a dot pattern today.
            </p>
          </Panel>
        ) : slug === 'theme' ? (
          <Panel title="Global theme">
            <SettingsThemeControl theme={preferences.theme} density={preferences.density} fontScale={preferences.fontScale} />
          </Panel>
        ) : (
          <Panel title="Text size and density">
            <SettingsThemeControl theme={preferences.theme} density={preferences.density} fontScale={preferences.fontScale} />
          </Panel>
        )}
        {slug !== 'media' ? <KeyboardShortcuts /> : null}
        <Note>These preferences apply across devices because they are saved to your account.</Note>
      </div>
    </Page>
  )
}
