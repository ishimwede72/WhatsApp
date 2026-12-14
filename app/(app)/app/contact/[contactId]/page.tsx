import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getContact } from '@/lib/services/contacts'
import { getPublicProfile } from '@/lib/services/users'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'
import { ContactActions } from '@/components/contacts/contact-actions'

export const metadata = { title: 'Contact' }
export const dynamic = 'force-dynamic'

export default async function ContactPage({ params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params
  const auth = await requireUser(`/app/contact/${contactId}`)
  const contact = await getContact(auth.userId, contactId).catch(() => null)
  if (!contact) notFound()
  const profile = await getPublicProfile(auth.userId, contact.contact_user_id).catch(() => null)
  if (!profile) notFound()
  return (
    <Page title={contact.name} description={profile.about ?? undefined} back={{ href: '/app/contacts', label: 'contacts' }}>
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] py-6">
          <Avatar name={contact.name} src={profile.avatarUrl} size="xl" presence={profile.presence as 'online' | 'away' | 'offline'} />
          <p className="text-[16px] font-semibold">{contact.name}</p>
          <p className="text-[12.5px] text-[var(--text-secondary)]">{profile.about ?? 'No about text'}</p>
          <div className="flex gap-1.5">
            {contact.is_favorite ? <Badge tone="primary">favorite</Badge> : null}
            <Badge tone={contact.blocked ? 'error' : 'success'}>{contact.blocked ? 'blocked' : profile.presence}</Badge>
          </div>
        </div>
        <ContactActions contactId={contactId} userId={contact.contact_user_id} isFavorite={contact.is_favorite} blocked={contact.blocked} />
        <Panel title="More">
          <ul className="grid gap-1.5 text-[13px]">
            <li><Link className="text-[var(--primary)]" href={`/app/contact/${contactId}/profile`}>Full profile</Link></li>
            <li><Link className="text-[var(--primary)]" href={`/app/contact/${contactId}/media`}>Shared media</Link></li>
            <li><Link className="text-[var(--primary)]" href={`/app/contact/${contactId}/security`}>Safety and reporting</Link></li>
          </ul>
        </Panel>
        <Note>Blocking this contact also hides their status updates from you.</Note>
      </div>
    </Page>
  )
}
