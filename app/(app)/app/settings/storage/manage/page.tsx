import { StorageSection } from '@/components/settings/storage-section'

export const metadata = { title: 'Manage media' }
export const dynamic = 'force-dynamic'

export default function StorageManagePage() {
  return <StorageSection slug="manage" title="Manage media" description="Delete what you no longer need" />
}
