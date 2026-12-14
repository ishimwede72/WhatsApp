import { requireUser } from '@/lib/auth/session'
import { listContacts } from '@/lib/services/contacts'
import { Page } from '@/components/layout/page'
import { CreateGroupForm } from '@/components/groups/create-group-form'

export const metadata = { title: 'New group' }

export default async function NewGroupPage() {
  const auth = await requireUser('/app/groups/new')
  const contacts = await listContacts(auth.userId)
  return (
    <Page title="New group" description="Name it, pick members, done." back={{ href: '/app/groups', label: 'groups' }}>
      <CreateGroupForm contacts={contacts} />
    </Page>
  )
}
