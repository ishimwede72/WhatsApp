import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search Messages' }
export const dynamic = 'force-dynamic'

export default async function SearchMessagesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="messages" title="Search Messages" initialQuery={q ?? ''} />
}
