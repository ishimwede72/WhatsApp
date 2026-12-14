import { requireUser } from '@/lib/auth/session'
import { AddContactForm } from '@/components/contacts/add-contact-form'
import { Page, Note } from '@/components/layout/page'

export const metadata = { title: 'Add a contact' }

export default async function NewContactPage() {
  await requireUser('/app/contacts/new')
  return (
    <Page title="Add a contact" description="Search for someone who already has an account" back={{ href: '/app/contacts', label: 'contacts' }}>
      <div className="space-y-4">
        <AddContactForm />
        <Note>You can only add people who already registered — no phone book upload is performed.</Note>
      </div>
    </Page>
  )
}
