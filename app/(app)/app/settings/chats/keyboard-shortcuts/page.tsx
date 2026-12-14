import { ChatAppearanceSection } from '@/components/settings/chat-appearance-section'

export const metadata = { title: 'Keyboard shortcuts' }
export const dynamic = 'force-dynamic'

export default function ChatKeyboardShortcutsPage() {
  return <ChatAppearanceSection slug="keyboard-shortcuts" title="Keyboard shortcuts" description="Move around without the mouse" />
}
