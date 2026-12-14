import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Documents' }
export const dynamic = 'force-dynamic'

export default function MediaDocumentsPage() {
  return <MediaKindSection slug="documents" title="Documents" description="Files and attachments" />
}
