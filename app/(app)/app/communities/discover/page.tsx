import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { discoverCommunities } from '@/lib/services/communities'
import { Page, Panel } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { JoinCommunityButton } from '@/components/social/join-community-button'

export const metadata = { title: 'Discover communities' }
export const dynamic = 'force-dynamic'

export default async function DiscoverCommunitiesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const auth = await requireUser('/app/communities/discover')
  const communities = await discoverCommunities(auth.userId, q)
  return (
    <Page title="Discover communities" description="Public communities you have not joined" back={{ href: '/app/communities', label: 'communities' }}>
      <div className="space-y-4">
        <form action="/app/communities/discover" className="flex gap-2">
          <input name="q" defaultValue={q ?? ''} placeholder="Search communities" aria-label="Search communities" className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13.5px]" />
          <button type="submit" className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]">Search</button>
        </form>
        {communities.length === 0 ? (
          <EmptyState title="Nothing to join" description="No public communities match. You can create your own." />
        ) : (
          <Panel title={`${communities.length} community${communities.length === 1 ? '' : 'ies'}`}>
            <ul className="divide-y divide-[var(--divider)]">
              {communities.map((community) => (
                <li key={community.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={community.name} src={community.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/communities/${community.id}`} className="block truncate text-[13.5px] font-medium">{community.name}</Link>
                    <p className="truncate text-[12px] text-[var(--text-secondary)]">{community.memberCount} members · {community.groupCount} groups</p>
                  </div>
                  <JoinCommunityButton communityId={community.id} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </Page>
  )
}
