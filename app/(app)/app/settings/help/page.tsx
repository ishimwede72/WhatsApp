import { requireUser } from '@/lib/auth/session'
import { Page, Rows, Row, Note } from '@/components/layout/page'
import { BookOpen, LifeBuoy } from 'lucide-react'

export const metadata = { title: 'Help' }

export default async function SettingsHelpPage() {
  await requireUser('/app/settings/help')
  return (
    <Page title="Help" description="Guides, troubleshooting and contact" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <Rows>
          <Row icon={<BookOpen className="h-4 w-4" aria-hidden />} title="Help centre" description="Getting started, messaging, calls, privacy" href="/app/help" />
          <Row icon={<LifeBuoy className="h-4 w-4" aria-hidden />} title="Contact support" description="Report a problem to the operator" href="/app/help/contact" />
        </Rows>
        <Note>The help centre is written for this deployment and links back to the real screens — no placeholder articles.</Note>
      </div>
    </Page>
  )
}
