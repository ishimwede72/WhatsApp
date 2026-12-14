import Link from 'next/link'
import { Star } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listContacts } from '@/lib/services/contacts'
import { Page, Rows, Row } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'

export const metadata = { title: 'Favorite contacts' }
export const dynamic = 'force-dynamic'

export default async function CallFavoritesPage() {
  const auth = await requireUser('/app/calls/favorites')
  const favorites = await listContacts(auth.userId, 'favorites')
  return (
    <Page title="Favorites" description={`${favorites.length} starred contact${favorites.length === 1 ? '' : 's'}`} back={{ href: '/app/calls', label: 'calls' }}>
      {favorites.length === 0 ? (
        <EmptyState icon={<Star className="h-5 w-5" aria-hidden />} title="No favorites" description="Star a contact to reach them in one tap." action={<Link className="text-[13px] font-semibold text-[var(--primary)]" href="/app/contacts">Open contacts</Link>} />
      ) : (
        <Rows>
          {favorites.map((contact) => (
            <Row key={contact.id} icon={<Avatar name={contact.name} src={contact.avatarUrl} size="xs" presence={contact.presence as 'online' | 'away' | 'offline'} />} title={contact.name} description={contact.about ?? 'No about text'} href={`/app/calls/new?contact=${contact.userId}`} />
          ))}
        </Rows>
      )}
    </Page>
  )
}
