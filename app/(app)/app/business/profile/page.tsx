import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getBusinessProfile } from '@/lib/services/business'
import { getPublicProfile } from '@/lib/services/users'
import { Page, Panel } from '@/components/layout/page'
import { Avatar } from '@/components/ui'

export const metadata = { title: 'Business profile' }
export const dynamic = 'force-dynamic'

export default async function BusinessProfilePage() {
  const auth = await requireUser('/app/business/profile')
  const [profile, user] = await Promise.all([getBusinessProfile(auth.userId), getPublicProfile(auth.userId, auth.userId)])
  return (
    <Page title="Business profile" description="How customers see you" back={{ href: '/app/business', label: 'business' }} action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/business/profile/edit">Edit</Link>}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <Avatar name={profile?.name ?? auth.user.name} src={user?.avatarUrl ?? null} size="lg" />
          <div>
            <p className="text-[15px] font-semibold">{profile?.name ?? 'No business profile yet'}</p>
            <p className="text-[12.5px] text-[var(--text-secondary)]">{profile?.category ?? 'Add a category'}</p>
          </div>
        </div>
        <Panel title="Details">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Description</dt><dd className="text-right">{profile?.description ?? '—'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Address</dt><dd className="text-right">{profile?.address ?? '—'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Website</dt><dd className="text-right">{profile?.website ?? '—'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Email</dt><dd className="text-right">{profile?.email ?? '—'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Phone</dt><dd className="text-right">{profile?.phone ?? '—'}</dd></div>
          </dl>
        </Panel>
      </div>
    </Page>
  )
}
