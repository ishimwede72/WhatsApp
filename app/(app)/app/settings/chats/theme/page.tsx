import { ChatAppearanceSection } from '@/components/settings/chat-appearance-section'

export const metadata = { title: 'Theme' }
export const dynamic = 'force-dynamic'

export default function ChatThemePage() {
  return <ChatAppearanceSection slug="theme" title="Theme" description="Light, dark or system" />
}
