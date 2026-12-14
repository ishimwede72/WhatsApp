import { NotificationSubSetting } from '@/components/settings/notification-sub-setting'

export const metadata = { title: 'Message notifications' }
export const dynamic = 'force-dynamic'

export default function NotificationMessagesPage() {
  return <NotificationSubSetting slug="messages" title="Message notifications" description="Tone and behaviour for direct messages" />
}
