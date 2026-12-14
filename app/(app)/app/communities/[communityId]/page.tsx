import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getCommunity } from '@/lib/services/communities'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'
import { JoinCommunityButton } from '@/components/social/join-community-button'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Community' }
export const dynamic = 'force-dynamic'

export default async function CommunityPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  const auth = await requireUser(`/app/communities/${communityId}`)
  const community = await getCommunity(communityId, auth.userId).catch(() => null)
  if (!community) notFound()
  const member = Boolean(community.myRole)
  const links = [
    { href: `/app/communities/${communityId}/about`, label: 'About' },
    { href: `/app/communities/${communityId}/groups`, label: 'Groups' },
    { href: `/app/communities/${communityId}/announcements`, label: 'Announcements' },
    { href: `/app/communities/${communityId}/events`, label: 'Events' },
    { href: `/app/communities/${communityId}/polls`, label: 'Polls' },
    ...(member ? [{ href: `/app/communities/${communityId}/members`, label: 'Members' }] : []),
    ...(community.isOwner ? [
      { href: `/app/communities/${communityId}/admins`, label: 'Admins' },
      { href: `/app/communities/${communityId}/settings`, label: 'Settings' },
      { href: `/app/communities/${communityId}/invite`, label: 'Invite' },
    ] : []),
  ]
  return (
    <Page title={community.name} description={`${community.memberCount} members · ${community.groupCount} groups`} back={{ href: '/app/communities', label: 'communities' }}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <Avatar name={community.name} src={community.avatarUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">{community.name}</p>
            <p className="text-[12.5px] text-[var(--text-secondary)]">{community.description ?? 'No description'}</p>
            <div className="mt-1 flex gap-1.5">
              <Badge tone={community.isPublic ? 'success' : 'neutral'}>{community.isPublic ? 'public' : 'private'}</Badge>
              {community.myRole ? <Badge tone="primary">{community.myRole}</Badge> : null}
            </div>
          </div>
          {!member ? <JoinCommunityButton communityId={communityId} /> : null}
        </div>
        <div className="flex flex-wrap gap-2 text-[12.5px]">
          {links.map((link) => (
            <Link key={link.href} className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={link.href}>{link.label}</Link>
          ))}
        </div>
        <Panel title="Latest announcements">
          {community.announcements.length === 0 ? (
            <EmptyState title="No announcements" description="Admins post announcements here for every member." />
          ) : (
            <ul className="divide-y divide-[var(--divider)]">
              {community.announcements.slice(0, 5).map((a) => (
                <li key={a.id} className="py-2.5">
                  <p className="text-[13.5px]">{a.content}</p>
                  <p className="text-[11.5px] text-[var(--muted)]">{a.author ?? 'Admin'} · {formatDateTime(a.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Note>Membership is required to read member lists and post in community groups.</Note>
      </div>
    </Page>
  )
}
