import { NotificationSubSetting } from '@/components/settings/notification-sub-setting'

export const metadata = { title: 'Message previews' }
export const dynamic = 'force-dynamic'

export default function NotificationPreviewsPage() {
  return <NotificationSubSetting slug="previews" title="Message previews" description="How much text appears in alerts" />
}
