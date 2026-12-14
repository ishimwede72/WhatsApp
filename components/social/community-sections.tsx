import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import {
  createEvent,
  createPoll,
  getCommunity,
  listEvents,
  listMembers,
  listPolls,
  postAnnouncement,
} from '@/lib/services/communities'
import { listGroups } from '@/lib/services/groups'
import { Page, Panel, Note, Stats } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'
import { CommunityEventList } from './community-event-list'
import { CommunityPollList } from './community-poll-list'
import { CommunityInvitePanel } from './community-invite-panel'
import { CommunitySettingsForm } from './community-settings-form'
import { CommunityAnnouncementForm } from './community-announcement-form'
import { formatDateTime } from '@/lib/utils/time'

export type CommunitySection = 'about' | 'members' | 'admins' | 'groups' | 'announcements' | 'events' | 'polls' | 'settings' | 'invite'

export async function CommunitySectionPage({
  communityId,
  section,
  title,
  description,
}: {
  communityId: string
  section: CommunitySection
  title: string
  description: string
}) {
  const auth = await requireUser(`/app/communities/${communityId}/${section}`)
  const community = await getCommunity(communityId, auth.userId).catch(() => null)
  if (!community) notFound()
  const back = { href: `/app/communities/${communityId}`, label: community.name }
  const isAdmin = community.myRole === 'owner' || community.myRole === 'admin'
  const isMember = Boolean(community.myRole)

  if (!isMember) {
    return (
      <Page title={title} description={description} back={back}>
        <Note tone="warn">You must join this community to see this section.</Note>
      </Page>
    )
  }

  if (section === 'about') {
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          <Panel title="About">
            <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{community.description ?? 'No description yet.'}</p>
          </Panel>
          <Stats items={[
            { label: 'Members', value: String(community.memberCount) },
            { label: 'Groups', value: String(community.groupCount) },
            { label: 'Visibility', value: community.isPublic ? 'public' : 'private' },
            { label: 'Your role', value: community.myRole ?? 'member' },
          ]} />
          <Panel title="Shortcuts">
            <ul className="grid gap-1.5 text-[13px]">
              <li><Link className="text-[var(--primary)]" href={`/app/communities/${communityId}/groups`}>Browse groups</Link></li>
              <li><Link className="text-[var(--primary)]" href={`/app/communities/${communityId}/events`}>See events</Link></li>
              <li><Link className="text-[var(--primary)]" href={`/app/communities/${communityId}/announcements`}>Read announcements</Link></li>
            </ul>
          </Panel>
        </div>
      </Page>
    )
  }

  if (section === 'members' || section === 'admins') {
    const members = await listMembers(communityId, auth.userId)
    const list = section === 'admins' ? members.filter((m) => m.role !== 'member') : members
    return (
      <Page title={title} description={`${list.length} ${section === 'admins' ? 'admins' : 'members'}`} back={back}>
        {list.length === 0 ? (
          <EmptyState title="Nobody here" description="Add members to get started." />
        ) : (
          <Panel title={section === 'admins' ? 'Admins and owner' : 'Members'}>
            <ul className="divide-y divide-[var(--divider)]">
              {list.map((member) => (
                <li key={member.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={member.name} src={member.avatarUrl} size="xs" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/contact/${member.id}`} className="block truncate text-[13.5px] font-medium">{member.id === auth.userId ? `${member.name} (you)` : member.name}</Link>
                    <p className="truncate text-[11.5px] text-[var(--muted)]">joined {formatDateTime(member.joinedAt)}</p>
                  </div>
                  <Badge tone={member.role === 'owner' ? 'primary' : member.role === 'admin' ? 'info' : 'neutral'}>{member.role}</Badge>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </Page>
    )
  }

  if (section === 'groups') {
    const groups = community.groups
    const owned = await listGroups(auth.userId)
    const linkable = owned.filter((g) => !groups.some((cg) => cg.id === g.id))
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          {groups.length === 0 ? (
            <EmptyState title="No groups linked" description="Link a group you own to this community." />
          ) : (
            <Panel title={`${groups.length} linked group${groups.length === 1 ? '' : 's'}`}>
              <ul className="divide-y divide-[var(--divider)]">
                {groups.map((group) => (
                  <li key={group.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <Link href={`/app/groups/${group.id}`} className="block truncate text-[13.5px] font-medium">{group.name}</Link>
                      <p className="truncate text-[12px] text-[var(--text-secondary)]">{group.memberCount} members</p>
                    </div>
                    <Link className="shrink-0 text-[12px] font-semibold text-[var(--primary)]" href={`/app/chat/${group.conversationId}`}>Open chat</Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {isAdmin ? <CommunityGroupLinker communityId={communityId} options={linkable.map((g) => ({ id: g.id, name: g.name }))} /> : null}
          <Note>Only community admins can link or unlink groups.</Note>
        </div>
      </Page>
    )
  }

  if (section === 'announcements') {
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          {isAdmin ? <CommunityAnnouncementForm communityId={communityId} /> : null}
          {community.announcements.length === 0 ? (
            <EmptyState title="No announcements yet" description={isAdmin ? 'Post the first announcement above.' : 'Admins will post community news here.'} />
          ) : (
            <Panel title="History">
              <ul className="divide-y divide-[var(--divider)]">
                {community.announcements.map((a) => (
                  <li key={a.id} className="py-2.5">
                    <p className="text-[13.5px]">{a.content}</p>
                    <p className="text-[11.5px] text-[var(--muted)]">{a.author ?? 'Admin'} · {formatDateTime(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </Page>
    )
  }

  if (section === 'events') {
    const events = await listEvents(communityId, auth.userId)
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          {isAdmin ? <CommunityEventCreator communityId={communityId} /> : null}
          <CommunityEventList communityId={communityId} events={events} />
          <Note>RSVPs are visible to community admins so they can plan capacity.</Note>
        </div>
      </Page>
    )
  }

  if (section === 'polls') {
    const polls = await listPolls(communityId, auth.userId)
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          {isAdmin ? <CommunityPollCreator communityId={communityId} /> : null}
          <CommunityPollList communityId={communityId} polls={polls} />
        </div>
      </Page>
    )
  }

  if (section === 'settings') {
    if (!isAdmin) {
      return (
        <Page title={title} description={description} back={back}>
          <Note tone="warn">Only community admins can change settings.</Note>
        </Page>
      )
    }
    return (
      <Page title={title} description={description} back={back}>
        <CommunitySettingsForm communityId={communityId} initial={{ name: community.name, description: community.description ?? '' }} />
      </Page>
    )
  }

  // invite
  return (
    <Page title={title} description={description} back={back}>
      <CommunityInvitePanel communityId={communityId} canInvite={isAdmin} />
    </Page>
  )
}

import { CommunityGroupLinker } from './community-group-linker'
import { CommunityEventCreator } from './community-event-creator'
import { CommunityPollCreator } from './community-poll-creator'
void createEvent
void createPoll
void postAnnouncement
