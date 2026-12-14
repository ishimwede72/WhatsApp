import { ChatAppearanceSection } from '@/components/settings/chat-appearance-section'

export const metadata = { title: 'Wallpaper' }
export const dynamic = 'force-dynamic'

export default function ChatWallpaperPage() {
  return <ChatAppearanceSection slug="wallpaper" title="Wallpaper" description="Chat background pattern" />
}
