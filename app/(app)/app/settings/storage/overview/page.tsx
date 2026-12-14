import { StorageSection } from '@/components/settings/storage-section'

export const metadata = { title: 'Storage overview' }
export const dynamic = 'force-dynamic'

export default function StorageOverviewPage() {
  return <StorageSection slug="overview" title="Storage overview" description="Where your bytes go" />
}
