import { requireUser } from '@/lib/auth/session'
import { aiStatus } from '@/lib/services/ai'
import { env } from '@/lib/env'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge } from '@/components/ui'

export const metadata = { title: 'About' }
export const dynamic = 'force-dynamic'

export default async function AboutPage() {
  await requireUser('/app/settings/about')
  const ai = aiStatus()
  return (
    <Page title="About" description="Version and runtime" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <Panel title="Build">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">App</dt><dd>WhatsApp Messenger 1.0.0</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Node</dt><dd>{process.version}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Environment</dt><dd>{env.NODE_ENV}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Storage driver</dt><dd>{env.STORAGE_DRIVER}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Mail driver</dt><dd>{env.MAIL_DRIVER}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Assistant</dt><dd><Badge tone={ai.configured ? 'success' : 'neutral'}>{ai.configured ? ai.provider : 'not configured'}</Badge></dd></div>
          </dl>
        </Panel>
        <Panel title="Independence">
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            This is an independent implementation inspired by familiar messaging patterns. It ships its own logo, palette
            and copy and contains no third-party proprietary assets.
          </p>
        </Panel>
        <Note>The feature tracker in docs/feature-status.md records exactly what is verified, in progress or unsupported.</Note>
      </div>
    </Page>
  )
}
