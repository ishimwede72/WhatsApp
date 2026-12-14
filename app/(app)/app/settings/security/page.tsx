import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getSecurityOverview } from '@/lib/services/settings'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Security' }
export const dynamic = 'force-dynamic'

export default async function SecuritySettingsPage() {
  const auth = await requireUser('/app/settings/security')
  const security = await getSecurityOverview(auth.userId)
  return (
    <Page title="Security" description="Protect your account" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <Stats items={[
          { label: 'Two-step', value: security.twoStepEnabled ? 'on' : 'off' },
          { label: 'Sessions', value: String(security.sessions.length) },
          { label: 'Recovery email', value: security.recoveryEmail ? 'set' : 'none' },
          { label: 'Audit entries', value: String(security.audit.length) },
        ]} />
        <Panel title="Shortcuts">
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/security/two-step">Two-step verification</Link></li>
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/security/devices">Devices</Link></li>
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/profile/sessions">Sessions</Link></li>
            <li className="py-2"><Link className="font-medium text-[var(--primary)]" href="/app/settings/security/passkeys">Passkeys</Link></li>
          </ul>
        </Panel>
        <Panel title="Recent activity">
          <ul className="space-y-1.5 text-[12.5px] text-[var(--text-secondary)]">
            {security.audit.slice(0, 10).map((entry) => (
              <li key={entry.id} className="flex justify-between gap-2">
                <span>{entry.action}</span>
                <span className="text-[11px] text-[var(--muted)]">{formatDateTime(entry.createdAt)}</span>
              </li>
            ))}
            {security.audit.length === 0 ? <li>Nothing recorded yet.</li> : null}
          </ul>
        </Panel>
        <Note>Two-step verification uses a 6-digit PIN hashed with Argon2id, plus optional recovery email.</Note>
      </div>
    </Page>
  )
}
