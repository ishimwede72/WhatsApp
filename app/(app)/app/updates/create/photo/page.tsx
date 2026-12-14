import { StatusComposer } from '@/components/status/status-composer'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Photo status' }

export default function PhotoStatusPage() {
  return (
    <Page title="Photo status" back={{ href: '/app/updates/create', label: 'create status' }}>
      <StatusComposer kind="image" />
    </Page>
  )
}
