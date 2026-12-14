import Link from 'next/link'
import { Plus, Users } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { discoverCommunities, listCommunities } from '@/lib/services/communities'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'

export const metadata = { title: 'Communities' }
export const dynamic = 'force-dynamic'

export default async function CommunitiesPage() {
  const auth = await requireUser('/app/communities')
  const [mine, discover] = await Promise.all([listCommunities(auth.userId), discoverCommunities(auth.userId)])
  return (
    <Page
      title="Communities"
      description="Groups of groups with announcements"
      action={<Link className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-3 py-2 text-[12.5px] font-semibold text-[var(--primary-contrast)]" href="/app/communities/create"><Plus className="h-4 w-4" aria-hidden /> Create</Link>}
    >
      <div className="space-y-4">
        <Panel title="Your communities">
          {mine.length === 0 ? (
            <EmptyState icon={<Users className="h-5 w-5" aria-hidden />} title="No communities yet" description="Create one for an organisation, a class or a neighbourhood." />
          ) : (
            <ul className="divide-y divide-[var(--divider)]">
              {mine.map((community) => (
                <li key={community.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={community.name} src={community.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/communities/${community.id}`} className="block truncate text-[13.5px] font-medium">{community.name}</Link>
                    <p className="truncate text-[12px] text-[var(--text-secondary)]">{community.memberCount} members · {community.groupCount} groups</p>
                  </div>
                  <Badge tone={community.myRole === 'owner' ? 'primary' : 'neutral'}>{community.myRole ?? 'member'}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Discover public communities">
          {discover.length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)]">No public communities to join right now.</p>
          ) : (
            <ul className="divide-y divide-[var(--divider)]">
              {discover.map((community) => (
                <li key={community.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={community.name} src={community.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/communities/${community.id}`} className="block truncate text-[13.5px] font-medium">{community.name}</Link>
                    <p className="truncate text-[12px] text-[var(--text-secondary)]">{community.description ?? 'No description'}</p>
                  </div>
                  <Link className="shrink-0 text-[12px] font-semibold text-[var(--primary)]" href={`/app/communities/${community.id}`}>Open</Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="grid grid-cols-2 gap-2 text-[13px]">
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/communities/discover">Discover</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/communities/create">Create</Link>
        </div>
        <Note>Communities bundle groups. Announcements are visible to every member; only admins can post them.</Note>
      </div>
    </Page>
  )
}
