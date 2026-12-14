import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Storage' }
export const dynamic = 'force-dynamic'

export default function MediaStoragePage() {
  return <MediaKindSection slug="storage" title="Storage" description="Usage summary" />
}
