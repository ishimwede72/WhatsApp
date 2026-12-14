import { requireUser } from '@/lib/auth/session'
import { aiStatus } from '@/lib/services/ai'
import { getPreferences } from '@/lib/services/settings'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge } from '@/components/ui'

export const metadata = { title: 'Assistant settings' }
export const dynamic = 'force-dynamic'

export default async function AiSettingsPage() {
  const auth = await requireUser('/app/ai/settings')
  const [status, preferences] = await Promise.all([aiStatus(), getPreferences(auth.userId)])
  return (
    <Page title="Assistant settings" description="Runtime configuration" back={{ href: '/app/ai', label: 'assistant' }}>
      <div className="space-y-4">
        <Panel title="Provider">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Provider</dt><dd><Badge tone={status.configured ? 'success' : 'warning'}>{status.provider}</Badge></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Model</dt><dd>{status.model ?? '—'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Configured</dt><dd>{status.configured ? 'yes' : 'no'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Your locale</dt><dd>{preferences.locale}</dd></div>
          </dl>
        </Panel>
        <Note>Provider credentials are server-side environment variables; they are never exposed to the browser.</Note>
      </div>
    </Page>
  )
}
