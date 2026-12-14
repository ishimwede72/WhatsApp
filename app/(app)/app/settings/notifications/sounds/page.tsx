import { NotificationSubSetting } from '@/components/settings/notification-sub-setting'

export const metadata = { title: 'Sounds' }
export const dynamic = 'force-dynamic'

export default function NotificationSoundsPage() {
  return <NotificationSubSetting slug="sounds" title="Sounds" description="In-app sounds for messages and calls" />
}
