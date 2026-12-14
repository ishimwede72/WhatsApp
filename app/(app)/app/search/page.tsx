import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { searchAll } from '@/lib/services/search'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Search' }
export const dynamic = 'force-dynamic'

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const auth = await requireUser('/app/search')
  const term = (q ?? '').trim()
  const results = term ? await searchAll(auth.userId, term) : null

  return (
    <Page title="Search" description={term ? `Results for “${term}”` : 'Search messages, people, groups, channels and media'}>
      <div className="space-y-4">
        <form action="/app/search" className="flex gap-2">
          <input
            name="q"
            defaultValue={term}
            placeholder="Search everything"
            aria-label="Search"
            className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13.5px]"
          />
          <button type="submit" className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]">Search</button>
        </form>

        {!term ? (
          <div className="grid grid-cols-2 gap-2 text-[12.5px]">
            {['messages', 'contacts', 'groups', 'channels', 'communities', 'media', 'documents', 'advanced'].map((slug) => (
              <Link key={slug} href={`/app/search/${slug}${term ? `?q=${encodeURIComponent(term)}` : ''}`} className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium capitalize">{slug}</Link>
            ))}
          </div>
        ) : (
          <>
            {results && results.messages.length === 0 && results.contacts.length === 0 && results.groups.length === 0 ? (
              <EmptyState title="No results" description={`Nothing matched “${term}”.`} />
            ) : null}
            {results?.messages.length ? (
              <Panel title="Messages">
                <ul className="divide-y divide-[var(--divider)]">
                  {results.messages.map((message) => (
                    <li key={message.id} className="py-2.5">
                      <Link href={`/app/messages/${message.id}`} className="block text-[13px]">{message.content}</Link>
                      <p className="text-[11.5px] text-[var(--muted)]">{message.senderName ?? 'Unknown'} · {message.conversationTitle} · {formatDateTime(message.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
            {results?.contacts.length ? (
              <Panel title="People">
                <ul className="divide-y divide-[var(--divider)]">
                  {results.contacts.map((person) => (
                    <li key={person.id} className="flex items-center gap-3 py-2.5">
                      <Avatar name={person.name} src={person.avatarUrl} size="xs" />
                      <Link href={`/app/contact/${person.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{person.name}</Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
            {results?.groups.length ? (
              <Panel title="Groups">
                <ul className="divide-y divide-[var(--divider)]">
                  {results.groups.map((group) => (
                    <li key={group.id} className="flex items-center justify-between gap-2 py-2.5">
                      <Link href={`/app/groups/${group.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{group.name}</Link>
                      <span className="text-[11.5px] text-[var(--muted)]">{group.memberCount} members</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
            {results?.media.length ? (
              <Panel title="Your media">
                <ul className="divide-y divide-[var(--divider)]">
                  {results.media.map((file) => (
                    <li key={file.id} className="py-2"><a className="text-[13px] text-[var(--primary)]" href={file.url}>{file.name}</a></li>
                  ))}
                </ul>
              </Panel>
            ) : null}
          </>
        )}
        <Note>Message search respects participation: you only see messages from chats you are in.</Note>
      </div>
    </Page>
  )
}
