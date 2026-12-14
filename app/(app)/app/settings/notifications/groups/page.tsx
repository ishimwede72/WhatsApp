import { NotificationSubSetting } from '@/components/settings/notification-sub-setting'

export const metadata = { title: 'Group notifications' }
export const dynamic = 'force-dynamic'

export default function NotificationGroupsPage() {
  return <NotificationSubSetting slug="groups" title="Group notifications" description="Mentions-only and per-group rules" />
}
