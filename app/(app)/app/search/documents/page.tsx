import { SearchSection } from '@/components/social/search-section'

export const metadata = { title: 'Search Documents' }
export const dynamic = 'force-dynamic'

export default async function SearchDocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return <SearchSection slug="documents" title="Search Documents" initialQuery={q ?? ''} />
}
