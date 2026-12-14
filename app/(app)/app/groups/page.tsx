import Link from 'next/link'
import { Plus, Users, Mail } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listGroups } from '@/lib/services/groups'
import { listInvitations } from '@/lib/services/groups'
import { Page, Rows, Row, Stats } from '@/components/layout/page'
import { Avatar, Button, EmptyState, Badge } from '@/components/ui'
import { relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'Groups' }

export default async function GroupsPage() {
  const auth = await requireUser('/app/groups')
  const [groups, invitations] = await Promise.all([listGroups(auth.userId), listInvitations(auth.userId)])
  const adminOf = groups.filter((g) => g.myRole === 'owner' || g.myRole === 'admin').length

  return (
    <Page
      title="Groups"
      description={`${groups.length} groups · ${adminOf} you administer`}
      action={
        <Link href="/app/groups/new">
          <Button size="sm">
            <Plus className="h-4 w-4" aria-hidden /> New group
          </Button>
        </Link>
      }
    >
      <Stats
        items={[
          { label: 'Groups', value: String(groups.length) },
          { label: 'Admin', value: String(adminOf) },
          { label: 'Invitations', value: String(invitations.length) },
        ]}
      />

      {invitations.length ? (
        <div className="mt-4">
          <Link
            href="/app/groups/invitations"
            className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--primary)] bg-[var(--primary-soft)] px-3 py-2.5 text-[13px] font-medium text-[var(--primary)]"
          >
            <Mail className="h-4 w-4" aria-hidden />
            {invitations.length} pending group invitation{invitations.length === 1 ? '' : 's'}
          </Link>
        </div>
      ) : null}

      <div className="mt-4">
        {groups.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden />}
            title="No groups yet"
            description="Groups keep project threads, families and friend circles in one place."
            action={
              <Link href="/app/groups/new">
                <Button size="sm">Create a group</Button>
              </Link>
            }
          />
        ) : (
          <Rows>
            {groups.map((g) => (
              <Row
                key={g.id}
                icon={<Avatar name={g.name} src={g.avatarUrl} size="sm" />}
                title={g.name}
                description={g.description ?? `${g.memberCount} members`}
                meta={g.lastActivity ? relativeTime(g.lastActivity) : null}
                href={`/app/groups/${g.id}`}
                trailing={
                  g.myRole !== 'member' ? (
                    <Badge tone="info">{g.myRole}</Badge>
                  ) : (
                    <span className="text-[11.5px] text-[var(--text-muted)]">{g.memberCount}</span>
                  )
                }
              />
            ))}
          </Rows>
        )}
      </div>
    </Page>
  )
}
