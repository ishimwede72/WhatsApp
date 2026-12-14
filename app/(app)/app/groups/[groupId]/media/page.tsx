import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Image as ImageIcon } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Panel } from '@/components/layout/page'

export const metadata = { title: 'Group media' }

export default async function GroupMediaPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/media`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  const links = [
    { href: `/app/chat/${group.conversationId}/media/photos`, label: 'Photos' },
    { href: `/app/chat/${group.conversationId}/media/videos`, label: 'Videos' },
    { href: `/app/chat/${group.conversationId}/media/documents`, label: 'Documents' },
    { href: `/app/chat/${group.conversationId}/media/links`, label: 'Links' },
    { href: `/app/chat/${group.conversationId}/media/audio`, label: 'Audio' },
  ]
  return (
    <Page title="Media" description={group.name} back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <Panel title="Browse by type" description="Media is authorized against this conversation only.">
        <ul className="grid gap-2 sm:grid-cols-2">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2.5 text-[13px] font-medium hover:bg-[var(--divider)]"
              >
                <ImageIcon className="h-4 w-4 text-[var(--primary)]" aria-hidden /> {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </Page>
  )
}
