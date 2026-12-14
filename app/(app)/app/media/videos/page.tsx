import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Videos' }
export const dynamic = 'force-dynamic'

export default function MediaVideosPage() {
  return <MediaKindSection slug="videos" title="Videos" description="Video files" />
}
