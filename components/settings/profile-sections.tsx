import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { getProfileCompletion, getPublicProfile } from '@/lib/services/users'
import { getNotificationPreferences, getPreferences, getPrivacySettings, getSecurityOverview } from '@/lib/services/settings'
import { listDevices, listOwnSessions } from '@/lib/services/auth'
import { Page, Panel, Note, Stats } from '@/components/layout/page'
import { Badge } from '@/components/ui'
import { ProfileEditForm } from './profile-edit-form'
import { ProfilePhotoForm } from './profile-photo-form'
import { ProfileContactForm } from './profile-contact-form'
import { AccountDangerZone } from './account-danger-zone'
import { SecurityPanel } from './security-panel'
import { SessionList } from './session-list'
import { formatDateTime } from '@/lib/utils/time'

export type ProfileSection = 'edit' | 'photo' | 'about' | 'qr' | 'account' | 'security' | 'devices' | 'sessions' | 'phone' | 'email'

export async function ProfileSectionPage({
  section,
  title,
  description,
}: {
  section: ProfileSection
  title: string
  description: string
}) {
  const auth = await requireUser(`/app/profile/${section}`)
  const back = { href: '/app/profile', label: 'profile' }

  if (section === 'edit') {
    return (
      <Page title={title} description={description} back={back}>
        <ProfileEditForm initialName={auth.user.name} initialAbout={auth.user.about ?? ''} userId={auth.userId} />
      </Page>
    )
  }

  if (section === 'photo') {
    const profile = await getPublicProfile(auth.userId, auth.userId)
    return (
      <Page title={title} description={description} back={back}>
        <ProfilePhotoForm userId={auth.userId} name={auth.user.name} avatarUrl={profile?.avatarUrl ?? null} />
      </Page>
    )
  }

  if (section === 'about') {
    return (
      <Page title={title} description={description} back={back}>
        <ProfileEditForm initialName={auth.user.name} initialAbout={auth.user.about ?? ''} userId={auth.userId} focusAbout />
      </Page>
    )
  }

  if (section === 'qr') {
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          <Panel title="Contact card">
            <p className="font-mono text-[12.5px] break-all text-[var(--text-secondary)]">whatsapp://user/{auth.userId}</p>
            <p className="mt-2 text-[12px] text-[var(--muted)]">
              An in-app QR image needs a QR encoder dependency, which this build does not include. The shareable card id
              above is real and can be pasted into the “Add contact” search.
            </p>
          </Panel>
          <Note tone="warn">QR image generation is PLANNED. Do not treat this page as a scannable code.</Note>
        </div>
      </Page>
    )
  }

  if (section === 'account') {
    const completion = await getProfileCompletion(auth.userId)
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          <Stats items={[
            { label: 'Contacts', value: String(completion.contactCount) },
            { label: 'Onboarded', value: completion.onboarded ? 'yes' : 'no' },
            { label: 'Name set', value: completion.hasName ? 'yes' : 'no' },
            { label: 'Avatar', value: completion.hasAvatar ? 'yes' : 'none' },
          ]} />
          <Panel title="Export your data">
            <p className="text-[13px] text-[var(--text-secondary)]">Download a JSON file with your profile, preferences, contacts, conversations and sessions.</p>
            <a className="mt-2 inline-flex rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2 text-[13px] font-semibold" href="/api/settings/export" download>Download export</a>
          </Panel>
          <AccountDangerZone />
        </div>
      </Page>
    )
  }

  if (section === 'security') {
    const [security, preferences] = await Promise.all([getSecurityOverview(auth.userId), getPreferences(auth.userId)])
    return (
      <Page title={title} description={description} back={back}>
        <SecurityPanel security={security} reducedMotion={preferences.reducedMotion} />
      </Page>
    )
  }

  if (section === 'devices') {
    const devices = await listDevices(auth.userId)
    return (
      <Page title={title} description={`${devices.length} device${devices.length === 1 ? '' : 's'}`} back={back} action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/profile/devices/link">Link device</Link>}>
        <Panel title="Signed in">
          <ul className="divide-y divide-[var(--divider)]">
            {devices.map((device) => (
              <li key={device.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <Link href={`/app/profile/devices/${device.id}`} className="block truncate text-[13.5px] font-medium">{device.name}</Link>
                  <p className="text-[11.5px] text-[var(--muted)]">{device.platform} · {device.browser ?? 'unknown browser'} · last active {formatDateTime(device.lastSeenAt)}</p>
                </div>
                <Badge tone={device.trusted ? 'success' : 'neutral'}>{device.trusted ? 'trusted' : 'unverified'}</Badge>
              </li>
            ))}
            {devices.length === 0 ? <li className="py-3 text-[13px] text-[var(--text-secondary)]">No devices recorded.</li> : null}
          </ul>
        </Panel>
      </Page>
    )
  }

  const sessions = await listOwnSessions(auth.userId, auth.sessionId)
  return (
    <Page title={section === 'sessions' ? title : title} description={description} back={back}>
      <div className="space-y-4">
        <SessionList sessions={sessions} />
        <Note>Signing out everywhere else keeps the session you are using right now.</Note>
      </div>
    </Page>
  )
}

export async function ProfilePhoneEmailSection({ mode }: { mode: 'phone' | 'email' }) {
  const auth = await requireUser(`/app/profile/${mode}`)
  const privacy = await getPrivacySettings(auth.userId)
  const notifications = await getNotificationPreferences(auth.userId)
  return (
    <Page title={mode === 'phone' ? 'Phone number' : 'Email address'} description="Change or verify this channel" back={{ href: '/app/profile', label: 'profile' }}>
      <ProfileContactForm
        mode={mode}
        userId={auth.userId}
        initial={mode === 'phone' ? auth.user.phone ?? '' : auth.user.email ?? ''}
        verified={mode === 'phone' ? auth.user.phoneVerified : auth.user.emailVerified}
        previews={String(notifications.previews)}
        privacyValue={privacy.about}
      />
    </Page>
  )
}

void getPreferences
