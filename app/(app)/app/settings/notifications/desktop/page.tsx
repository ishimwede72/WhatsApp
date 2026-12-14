import { NotificationSubSetting } from '@/components/settings/notification-sub-setting'

export const metadata = { title: 'Desktop notifications' }
export const dynamic = 'force-dynamic'

export default function NotificationDesktopPage() {
  return <NotificationSubSetting slug="desktop" title="Desktop notifications" description="Browser-level alerts" />
}
