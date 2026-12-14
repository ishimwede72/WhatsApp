import { ChatAppearanceSection } from '@/components/settings/chat-appearance-section'

export const metadata = { title: 'Media auto-download' }
export const dynamic = 'force-dynamic'

export default function ChatMediaPage() {
  return <ChatAppearanceSection slug="media" title="Media auto-download" description="Control data usage" />
}
