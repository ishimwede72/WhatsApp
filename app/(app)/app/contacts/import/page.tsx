import { requireUser } from '@/lib/auth/session'
import { ContactImportForm } from '@/components/contacts/contact-import-form'
import { Page, Note } from '@/components/layout/page'

export const metadata = { title: 'Import contacts' }

export default async function ImportContactsPage() {
  await requireUser('/app/contacts/import')
  return (
    <Page title="Import contacts" description="CSV with name and phone or email columns" back={{ href: '/app/contacts', label: 'contacts' }}>
      <div className="space-y-4">
        <ContactImportForm />
        <Note>Import runs in two passes: a dry run shows what would happen, then you confirm. Nothing is written during the dry run.</Note>
      </div>
    </Page>
  )
}
