import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Gallery' }
export const dynamic = 'force-dynamic'

export default function MediaGalleryPage() {
  return <MediaKindSection slug="gallery" title="Gallery" description="All media in a grid" />
}
