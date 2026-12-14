import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MessageSquare, Info, Settings, Image as ImageIcon, CalendarClock, BarChart3 } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Rows, Row, Panel, Stats } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'

export async function generateMetadata({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}`)
  try {
    const group = await getGroupForUser(groupId, auth.userId)
    return { title: group.name }
  } catch {
    return { title: 'Group' }
  }
}

export default async function GroupDetailPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  const me = group.members.find((m) => m.id === auth.userId)
  const canManage = me?.role === 'owner' || me?.role === 'admin'

  return (
    <Page title={group.name} description={`${group.members.length} members`} back={{ href: '/app/groups', label: 'groups' }}>
      <Stats
        items={[
          { label: 'Members', value: String(group.members.length) },
          { label: 'Admins', value: String(group.members.filter((m) => m.role !== 'member').length) },
          { label: 'Your role', value: me?.role ?? 'member' },
        ]}
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/app/chat/${group.conversationId}`} className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-3 py-2 text-[13px] font-semibold text-[var(--primary-contrast)] hover:bg-[var(--primary-hover)]">
          <MessageSquare className="h-4 w-4" aria-hidden /> Open chat
        </Link>
        {canManage ? (
          <Link href={`/app/groups/${groupId}/settings`} className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] font-medium hover:bg-[var(--divider)]">
            <Settings className="h-4 w-4" aria-hidden /> Settings
          </Link>
        ) : null}
      </div>

      <div className="mt-4">
        <Rows>
          <Row icon={<Info className="h-4 w-4" aria-hidden />} title="Group info" description="Description, invite link and creation date" href={`/app/groups/${groupId}/info`} />
          <Row icon={<MessageSquare className="h-4 w-4" aria-hidden />} title="Members" description={`${group.members.length} people`} href={`/app/groups/${groupId}/members`} />
          <Row icon={<ImageIcon className="h-4 w-4" aria-hidden />} title="Media" description="Photos, documents and links" href={`/app/groups/${groupId}/media`} />
          <Row icon={<CalendarClock className="h-4 w-4" aria-hidden />} title="Events" description="Plan a meetup with the group" href={`/app/groups/${groupId}/events`} />
          <Row icon={<BarChart3 className="h-4 w-4" aria-hidden />} title="Polls" description="Ask the group a question" href={`/app/groups/${groupId}/polls`} />
        </Rows>
      </div>

      <div className="mt-4">
        <Panel title="Who can do what" description="Owners and admins can change these at any time.">
          <ul className="space-y-1.5 text-[12.5px] text-[var(--text-secondary)]">
            <li><span className="font-medium text-[var(--text)]">edit_group:</span> {group.permissions.edit_group ?? 'admins'}</li>
            <li><span className="font-medium text-[var(--text)]">send_messages:</span> {group.permissions.send_messages ?? 'everyone'}</li>
            <li><span className="font-medium text-[var(--text)]">add_members:</span> {group.permissions.add_members ?? 'admins'}</li>
          </ul>
        </Panel>
      </div>

      <p className="mt-4 text-center text-[12px] text-[var(--text-muted)]">
        {group.members.slice(0, 6).map((m) => m.name).join(' · ')}
        {group.members.length > 6 ? ` +${group.members.length - 6} more` : ''}
      </p>
      <div className="mt-2 flex justify-center gap-1">
        {group.members.slice(0, 8).map((m) => (
          <Avatar key={m.id} name={m.name} src={m.avatarUrl} size="sm" />
        ))}
      </div>
      {me?.role === 'owner' ? <div className="mt-3 text-center"><Badge tone="success">You own this group</Badge></div> : null}
    </Page>
  )
}
