import { StorageSection } from '@/components/settings/storage-section'

export const metadata = { title: 'Data usage' }
export const dynamic = 'force-dynamic'

export default function StorageDataUsagePage() {
  return <StorageSection slug="data-usage" title="Data usage" description="Network usage by kind" />
}
