import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search Communities' }
export const dynamic = 'force-dynamic'

export default async function SearchCommunitiesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="communities" title="Search Communities" initialQuery={q ?? ''} />
}
