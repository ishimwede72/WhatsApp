import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getContact } from '@/lib/services/contacts'
import { Page, Note } from '@/components/layout/page'
import { ContactSecurityPanel } from '@/components/contacts/contact-security-panel'

export const metadata = { title: 'Safety' }
export const dynamic = 'force-dynamic'

export default async function ContactSecurityPage({ params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params
  const auth = await requireUser(`/app/contact/${contactId}/security`)
  const contact = await getContact(auth.userId, contactId).catch(() => null)
  if (!contact) notFound()
  return (
    <Page title="Safety and reporting" description={contact.name} back={{ href: `/app/contact/${contactId}`, label: contact.name }}>
      <div className="space-y-4">
        <ContactSecurityPanel contactId={contactId} userId={contact.contact_user_id} name={contact.name} favorite={contact.is_favorite} blocked={contact.blocked} />
        <Note>Reports are stored for review by the operator of this deployment. No automated takedown happens.</Note>
      </div>
    </Page>
  )
}
