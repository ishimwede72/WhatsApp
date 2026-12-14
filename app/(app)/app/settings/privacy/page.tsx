import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getPrivacySettings } from '@/lib/services/settings'
import { listBlocked } from '@/lib/services/contacts'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge } from '@/components/ui'
import { PrivacyForm } from '@/components/settings/privacy-form'

export const metadata = { title: 'Privacy' }
export const dynamic = 'force-dynamic'

const ROWS = [
  ['last-seen', 'Last seen & online', 'lastSeen'],
  ['profile-photo', 'Profile photo', 'profilePhoto'],
  ['about', 'About', 'about'],
  ['status', 'Status', 'status'],
  ['read-receipts', 'Read receipts', 'readReceipts'],
  ['groups', 'Groups', 'groups'],
  ['calls', 'Calls', 'calls'],
] as const

export default async function PrivacyPage() {
  const auth = await requireUser('/app/settings/privacy')
  const [privacy, blocked] = await Promise.all([getPrivacySettings(auth.userId), listBlocked(auth.userId)])
  return (
    <Page title="Privacy" description="Control what other people can see" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <Panel title="Who can see">
          <ul className="divide-y divide-[var(--divider)]">
            {ROWS.map(([slug, label, key]) => {
              const value = privacy[key]
              return (
                <li key={slug}>
                  <Link href={`/app/settings/privacy/${slug}`} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-[13.5px] font-medium">{label}</span>
                    <span className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
                      {typeof value === 'boolean' ? <Badge tone={value ? 'success' : 'neutral'}>{value ? 'on' : 'off'}</Badge> : <Badge tone="neutral">{String(value).replace('_', ' ')}</Badge>}
                      <span aria-hidden>›</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>
        <PrivacyForm privacy={privacy} />
        <Panel title="Blocked contacts">
          <p className="text-[13px] text-[var(--text-secondary)]">{blocked.length} blocked · <Link className="font-semibold text-[var(--primary)]" href="/app/settings/privacy/blocked">Manage</Link></p>
        </Panel>
        <Panel title="Advanced">
          <ul className="grid gap-1.5 text-[13px]">
            <li><Link className="text-[var(--primary)]" href="/app/settings/privacy/advanced">Disappearing messages default & protection</Link></li>
            <li><Link className="text-[var(--primary)]" href="/app/settings/security">Two-step verification</Link></li>
          </ul>
        </Panel>
        <Note>Privacy choices are enforced server-side when profiles and presence are read, not only hidden in the UI.</Note>
      </div>
    </Page>
  )
}
