import { ComingSoon } from '@/components/layout/coming-soon'

export const metadata = { title: 'Passkeys' }

export default function PasskeysPage() {
  return (
    <ComingSoon
      title="Passkeys"
      description="Sign in without a password using WebAuthn"
      state="PLANNED"
      back={{ href: '/app/settings/security', label: 'security' }}
      plan={[
        'Persist WebAuthn credential IDs and public keys per user in a new table',
        'Add registration and assertion endpoints using @simplewebauthn/server',
        'Expose a “Use a passkey” button on the login screen',
        'Cover registration, assertion and replay rejection with tests',
      ]}
    />
  )
}
