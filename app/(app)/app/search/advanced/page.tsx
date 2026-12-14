import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search Advanced search' }
export const dynamic = 'force-dynamic'

export default async function SearchAdvancedPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="advanced" title="Search Advanced search" initialQuery={q ?? ''} />
}
