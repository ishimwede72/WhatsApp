import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search People' }
export const dynamic = 'force-dynamic'

export default async function SearchContactsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="contacts" title="Search People" initialQuery={q ?? ''} />
}
