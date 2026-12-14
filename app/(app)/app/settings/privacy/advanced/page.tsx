import { requireUser } from '@/lib/auth/session'
import { getPreferences, getPrivacySettings } from '@/lib/services/settings'
import { Page, Panel, Note } from '@/components/layout/page'
import { AdvancedPrivacyForm } from '@/components/settings/advanced-privacy-form'

export const metadata = { title: 'Advanced privacy' }
export const dynamic = 'force-dynamic'

export default async function AdvancedPrivacyPage() {
  const auth = await requireUser('/app/settings/privacy/advanced')
  const [privacy, preferences] = await Promise.all([getPrivacySettings(auth.userId), getPreferences(auth.userId)])
  return (
    <Page title="Advanced privacy" description="Defaults that apply to new chats" back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        <AdvancedPrivacyForm privacy={privacy} sendOnEnter={preferences.sendOnEnter} />
        <Panel title="Encryption status">
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            Messages are stored in PostgreSQL and protected by TLS in transit plus access control at the API. This build
            does <strong>not</strong> implement end-to-end encryption, so the server can read message contents. Do not rely
            on it for high-risk conversations until the encryption work tracked in docs/security.md lands.
          </p>
        </Panel>
        <Note>This section states the real boundary instead of claiming encryption that does not exist.</Note>
      </div>
    </Page>
  )
}
