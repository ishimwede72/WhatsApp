import { requireUser } from '@/lib/auth/session'
import { listContacts } from '@/lib/services/contacts'
import { NewChatPicker } from '@/components/chat/new-chat-picker'

export const metadata = { title: 'New chat' }

export default async function NewChatPage() {
  const auth = await requireUser('/app/chats/new')
  const contacts = await listContacts(auth.userId, 'all')
  return <NewChatPicker contacts={contacts} />
}
