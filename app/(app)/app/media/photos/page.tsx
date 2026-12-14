import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Photos' }
export const dynamic = 'force-dynamic'

export default function MediaPhotosPage() {
  return <MediaKindSection slug="photos" title="Photos" description="Images you uploaded" />
}
