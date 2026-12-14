import { CreateCommunityForm } from '@/components/social/create-community-form'
import { Page, Note } from '@/components/layout/page'

export const metadata = { title: 'Create a community' }

export default function CreateCommunityPage() {
  return (
    <Page title="Create a community" description="A home for related groups and announcements" back={{ href: '/app/communities', label: 'communities' }}>
      <div className="space-y-4">
        <CreateCommunityForm />
        <Note>Creating a community also creates its announcements group, which you own.</Note>
      </div>
    </Page>
  )
}
