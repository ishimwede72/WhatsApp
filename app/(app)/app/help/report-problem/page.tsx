import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { Page, Panel, Note } from '@/components/layout/page'

export const metadata = { title: 'Report a problem' }

const TOPICS: [string, string, string][] = [
  ['/app/help/getting-started', 'Set up your profile', 'Name, photo and about text.'],
  ['/app/help/getting-started', 'Find people', 'Import contacts or search by email.'],
  ['/app/help/getting-started', 'Start a chat', 'Direct messages, groups and communities.'],
  ['/app/help/messaging', 'Edit and delete', 'Change a sent message or remove it for everyone.'],
  ['/app/help/messaging', 'Pin, star and search', 'Keep important messages close.'],
  ['/app/help/messaging', 'Scheduled messages', 'Queue a message for later.'],
  ['/app/help/calls', 'Start a call', 'Voice, video and screen sharing.'],
  ['/app/help/calls', 'Call links', 'Invite people who are not in the chat.'],
  ['/app/help/privacy', 'Audience settings', 'Last seen, profile photo and status.'],
  ['/app/help/security', 'Two-step verification', 'Add a PIN to your password.'],
  ['/app/help/security', 'Active sessions', 'See and revoke devices.'],
]

export default async function HelpReportProblemPage() {
  await requireUser('/app/help/report-problem')
  return (
    <Page title="Report a problem" description="Give us the details we need to fix it" back={{ href: '/app/help', label: 'help' }} >
      <div className="space-y-4">
        <Panel title="Topics">
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {TOPICS.map(([href, name, detail]) => (
              <li key={href + name} className="py-2">
                <Link className="font-medium text-[var(--primary)]" href={href}>{name}</Link>
                <p className="text-[11.5px] text-[var(--muted)]">{detail}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Still stuck?">
          <p className="text-[13px] text-[var(--text-secondary)]">
            Use <Link className="text-[var(--primary)]" href="/app/help/report-problem">Report a problem</Link> and include the screen you were on.
          </p>
        </Panel>
        <Note>These articles describe this build&apos;s actual behaviour and link to the real screens.</Note>
      </div>
    </Page>
  )
}
