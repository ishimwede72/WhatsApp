import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getProfileCompletion, getPublicProfile } from '@/lib/services/users'
import { getSecurityOverview } from '@/lib/services/settings'
import { Page, Panel, Stats } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'

export const metadata = { title: 'Profile' }
export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const auth = await requireUser('/app/profile')
  const [profile, completion, security] = await Promise.all([
    getPublicProfile(auth.userId, auth.userId),
    getProfileCompletion(auth.userId),
    getSecurityOverview(auth.userId),
  ])
  return (
    <Page title="Profile" description="How you appear to other people" action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/profile/edit">Edit</Link>}>
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] py-6">
          <Avatar name={auth.user.name} src={profile?.avatarUrl ?? null} size="xl" presence={(profile?.presence as 'online' | 'away' | 'offline') ?? 'online'} />
          <p className="text-[17px] font-semibold">{auth.user.name}</p>
          <p className="text-[12.5px] text-[var(--text-secondary)]">{auth.user.about ?? 'Add an about line'}</p>
          <div className="flex gap-1.5">
            <Badge tone={auth.user.emailVerified ? 'success' : 'warning'}>{auth.user.emailVerified ? 'email verified' : 'email unverified'}</Badge>
            <Badge tone={security.twoStepEnabled ? 'success' : 'neutral'}>{security.twoStepEnabled ? '2-step on' : '2-step off'}</Badge>
          </div>
        </div>
        <Stats items={[
          { label: 'Contacts', value: String(completion.contactCount) },
          { label: 'Sessions', value: String(security.sessions.length) },
          { label: 'Onboarded', value: completion.onboarded ? 'yes' : 'no' },
          { label: 'Avatar', value: completion.hasAvatar ? 'set' : 'none' },
        ]} />
        <Panel title="Manage">
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {[
              ['Edit profile', '/app/profile/edit'],
              ['Profile photo', '/app/profile/photo'],
              ['About', '/app/profile/about'],
              ['Phone number', '/app/profile/phone'],
              ['Email address', '/app/profile/email'],
              ['Account', '/app/profile/account'],
              ['Security', '/app/profile/security'],
              ['Devices', '/app/profile/devices'],
              ['Sessions', '/app/profile/sessions'],
              ['Share QR', '/app/profile/qr'],
            ].map(([label, href]) => (
              <li key={href} className="py-1"><Link className="block py-1.5 font-medium text-[var(--primary)]" href={href}>{label}</Link></li>
            ))}
          </ul>
        </Panel>
      </div>
    </Page>
  )
}
