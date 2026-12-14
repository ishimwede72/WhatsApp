import { StatusComposer } from '@/components/status/status-composer'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Video status' }

export default function VideoStatusPage() {
  return (
    <Page title="Video status" back={{ href: '/app/updates/create', label: 'create status' }}>
      <StatusComposer kind="video" />
    </Page>
  )
}
