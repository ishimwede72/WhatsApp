import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search Channels' }
export const dynamic = 'force-dynamic'

export default async function SearchChannelsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="channels" title="Search Channels" initialQuery={q ?? ''} />
}
