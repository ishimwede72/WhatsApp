import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Links' }
export const dynamic = 'force-dynamic'

export default function MediaLinksPage() {
  return <MediaKindSection slug="links" title="Links" description="Links shared in your chats" />
}
