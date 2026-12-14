import { CreateCallLinkForm } from '@/components/call/create-call-link-form'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Create a call link' }

export default function CreateCallLinkPage() {
  return (
    <Page title="Create a call link" description="Share a room URL with anyone" back={{ href: '/app/calls/links', label: 'call links' }}>
      <CreateCallLinkForm />
    </Page>
  )
}
