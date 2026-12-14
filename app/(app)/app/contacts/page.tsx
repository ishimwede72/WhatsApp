import Link from 'next/link'
import { UserPlus, Users } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listContacts } from '@/lib/services/contacts'
import { Page } from '@/components/layout/page'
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
        <Link
          href="/app/contacts/new"
          aria-label="Add contact"
          className="grid h-10 w-10 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] dark:hover:bg-[#374248]"
        >
          <UserPlus className="h-[21px] w-[21px]" aria-hidden />
        </Link>
      }
    >
      <div className="flex gap-2 overflow-x-auto no-scrollbar border-b border-[var(--divider)] bg-[var(--surface)] px-3 pb-2.5 pt-1">
        {[
          ['/app/contacts', 'All', !onlyFavorites],
          ['/app/contacts/favorites', 'Favourites', onlyFavorites],
          ['/app/contacts/blocked', 'Blocked', false],
          ['/app/contacts/import', 'Import', false],
        ].map(([href, label, active]) => (
          <Link
            key={href as string}
            href={href as string}
            aria-current={active ? 'page' : undefined}
            className={
              active
                ? 'shrink-0 rounded-full bg-[var(--primary-soft)] px-3 py-[5px] text-[13px] text-[var(--primary)] dark:bg-[#103529] dark:text-[#00a884]'
                : 'shrink-0 rounded-full bg-[var(--divider)] px-3 py-[5px] text-[13px] text-[var(--text-secondary)] hover:bg-[var(--border)] dark:bg-[#202c33] dark:hover:bg-[#2a3942]'
            }
          >
            {label as string}
          </Link>
        ))}
      </div>

      {contacts.length === 0 ? (
        <div className="px-4 py-8">
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden />}
            title={onlyFavorites ? 'No favourites yet' : 'No contacts yet'}
            description={onlyFavorites ? 'Star a contact to keep them at the top.' : 'Add people you know to start chatting quickly.'}
            action={
              <Link className="text-[14px] font-medium text-[var(--primary)] dark:text-[#00a884]" href="/app/contacts/new">
                Add a contact
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <p className="wa-section-label">{onlyFavorites ? 'Favourites' : `${contacts.length} contacts`}</p>
          <ul className="bg-[var(--surface)]" aria-label="Contacts">
            {contacts.map((contact) => (
              <li key={contact.id}>
                <Link href={`/app/contact/${contact.userId}`} className="wa-listrow">
                  <Avatar
                    name={contact.name}
                    src={contact.avatarUrl}
                    size="md"
                    presence={contact.presence as 'online' | 'away' | 'offline'}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="wa-title block truncate">{contact.name}</span>
                    <span className="wa-sub block truncate">
                      {contact.about ?? contact.phone ?? contact.email ?? 'No details'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-3 flex flex-wrap gap-2 bg-[var(--surface)] px-4 py-4 text-[14px]">
        <Link className="rounded-[7.5px] bg-[var(--bg)] px-3 py-2 font-medium dark:bg-[#182229]" href="/app/contacts/new">
          Add contact
        </Link>
        <Link className="rounded-[7.5px] bg-[var(--bg)] px-3 py-2 font-medium dark:bg-[#182229]" href="/app/contacts/blocked">
          Blocked contacts
        </Link>
        <Link className="rounded-[7.5px] bg-[var(--bg)] px-3 py-2 font-medium dark:bg-[#182229]" href="/app/contacts/import">
          Import from device
        </Link>
      </div>
    </Page>
  )
}
