import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search Groups' }
export const dynamic = 'force-dynamic'

export default async function SearchGroupsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="groups" title="Search Groups" initialQuery={q ?? ''} />
}
