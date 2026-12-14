import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Downloads' }
export const dynamic = 'force-dynamic'

export default function MediaDownloadsPage() {
  return <MediaKindSection slug="downloads" title="Downloads" description="Files you received" />
}
