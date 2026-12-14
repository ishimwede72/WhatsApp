import Link from 'next/link'
import { UserPlus, Users } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listContacts } from '@/lib/services/contacts'
import { Page, Panel } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'

export const metadata = { title: 'Contacts' }
export const dynamic = 'force-dynamic'

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter } = await searchParams
  const auth = await requireUser('/app/contacts')
  const onlyFavorites = filter === 'favorites'
  const contacts = await listContacts(auth.userId, onlyFavorites ? 'favorites' : 'all')

  return (
    <Page
      title="Contacts"
      description={`${contacts.length} contact${contacts.length === 1 ? '' : 's'}`}
      action={
        <Link href="/app/contacts/new" className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-3 py-2 text-[12.5px] font-semibold text-[var(--primary-contrast)]">
          <UserPlus className="h-4 w-4" aria-hidden /> Add
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/app/contacts" className="rounded-full border border-[var(--border)] px-3 py-1.5 text-[12.5px] font-medium" aria-current={!onlyFavorites}>All</Link>
          <Link href="/app/contacts/favorites" className="rounded-full border border-[var(--border)] px-3 py-1.5 text-[12.5px] font-medium" aria-current={onlyFavorites}>Favorites</Link>
          <Link href="/app/contacts/blocked" className="rounded-full border border-[var(--border)] px-3 py-1.5 text-[12.5px] font-medium">Blocked</Link>
          <Link href="/app/contacts/import" className="rounded-full border border-[var(--border)] px-3 py-1.5 text-[12.5px] font-medium">Import</Link>
        </div>
        {contacts.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden />}
            title={onlyFavorites ? 'No favorites yet' : 'No contacts yet'}
            description={onlyFavorites ? 'Star a contact to keep them at the top.' : 'Add people you know to start chatting quickly.'}
            action={<Link className="text-[13px] font-semibold text-[var(--primary)]" href="/app/contacts/new">Add a contact</Link>}
          />
        ) : (
          <Panel title={onlyFavorites ? 'Favorites' : 'All contacts'}>
            <ul className="divide-y divide-[var(--divider)]">
              {contacts.map((contact) => (
                <li key={contact.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={contact.name} src={contact.avatarUrl} size="sm" presence={contact.presence as 'online' | 'away' | 'offline'} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/contact/${contact.userId}`} className="block truncate text-[13.5px] font-medium">{contact.name}</Link>
                    <p className="truncate text-[12px] text-[var(--text-secondary)]">{contact.about ?? contact.phone ?? contact.email ?? 'No details'}</p>
                  </div>
                  <Link className="shrink-0 text-[11.5px] font-semibold text-[var(--primary)]" href={`/app/calls/new?contact=${contact.userId}`}>Call</Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </Page>
  )
}
