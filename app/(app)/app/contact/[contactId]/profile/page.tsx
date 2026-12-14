import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getContact } from '@/lib/services/contacts'
import { getPublicProfile } from '@/lib/services/users'
import { Page, Panel } from '@/components/layout/page'
import { Avatar } from '@/components/ui'

export const metadata = { title: 'Profile' }
export const dynamic = 'force-dynamic'

export default async function ContactProfilePage({ params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params
  const auth = await requireUser(`/app/contact/${contactId}/profile`)
  const contact = await getContact(auth.userId, contactId).catch(() => null)
  if (!contact) notFound()
  const profile = await getPublicProfile(auth.userId, contact.contact_user_id).catch(() => null)
  if (!contact || !profile) notFound()
  return (
    <Page title={`${contact.name} · profile`} back={{ href: `/app/contact/${contactId}`, label: contact.name }}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <Avatar name={profile.name} src={profile.avatarUrl} size="lg" presence={profile.presence as 'online' | 'away' | 'offline'} />
          <div>
            <p className="text-[15px] font-semibold">{profile.name}</p>
            <p className="text-[12.5px] text-[var(--text-secondary)]">{profile.about ?? 'No about text'}</p>
          </div>
        </div>
        <Panel title="Details">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Phone</dt><dd>{contact.phone ?? 'hidden'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Presence</dt><dd>{profile.presence}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Last seen</dt><dd>{profile.lastSeenAt ? new Date(profile.lastSeenAt).toLocaleString() : 'hidden'}</dd></div>
          </dl>
        </Panel>
      </div>
    </Page>
  )
}
