import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search Media' }
export const dynamic = 'force-dynamic'

export default async function SearchMediaPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="media" title="Search Media" initialQuery={q ?? ''} />
}
