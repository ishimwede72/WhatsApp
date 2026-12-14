import { MediaKindSection } from '@/components/media/media-kind-section'

export const metadata = { title: 'Audio' }
export const dynamic = 'force-dynamic'

export default function MediaAudioPage() {
  return <MediaKindSection slug="audio" title="Audio" description="Voice notes and audio" />
}
