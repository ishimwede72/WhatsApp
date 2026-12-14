import { StatusComposer } from '@/components/status/status-composer'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Text status' }

export default function TextStatusPage() {
  return (
    <Page title="Text status" description="24 hours, then it archives" back={{ href: '/app/updates/create', label: 'create status' }}>
      <StatusComposer kind="text" />
    </Page>
  )
}
