import { CreateChannelForm } from '@/components/social/create-channel-form'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Create a channel' }

export default function CreateChannelPage() {
  return (
    <Page title="Create a channel" description="Broadcast to followers; only you can post" back={{ href: '/app/channels', label: 'channels' }}>
      <CreateChannelForm />
    </Page>
  )
}
