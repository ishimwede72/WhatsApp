import { StorageSection } from '@/components/settings/storage-section'

export const metadata = { title: 'Largest files' }
export const dynamic = 'force-dynamic'

export default function StorageLargeFilesPage() {
  return <StorageSection slug="large-files" title="Largest files" description="Biggest single uploads" />
}
