import { ChatAppearanceSection } from '@/components/settings/chat-appearance-section'

export const metadata = { title: 'Font and text size' }
export const dynamic = 'force-dynamic'

export default function ChatFontPage() {
  return <ChatAppearanceSection slug="font" title="Font and text size" description="Reading comfort" />
}
