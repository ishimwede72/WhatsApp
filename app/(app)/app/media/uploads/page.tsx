import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Uploads' }
export const dynamic = 'force-dynamic'

export default function MediaUploadsPage() {
  return <MediaKindSection slug="uploads" title="Uploads" description="Files you sent" />
}
