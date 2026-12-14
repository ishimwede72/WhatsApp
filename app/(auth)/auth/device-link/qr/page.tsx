import Link from 'next/link'
import { QrCode } from 'lucide-react'
import { Page, Note } from '@/components/layout/page'

export const metadata = { title: 'Link with QR' }

export default function DeviceLinkQrPage() {
  return (
    <Page title="Link with QR" description="Scan from a signed-in device" back={{ href: '/auth/device-link', label: 'device linking' }}>
      <div className="space-y-4">
        <div className="grid place-items-center rounded-[var(--radius-lg)] border border-dashed border-[var(--border)] bg-[var(--surface)] py-10">
          <QrCode className="h-16 w-16 text-[var(--muted)]" aria-hidden />
          <p className="mt-3 max-w-xs text-center text-[13px] text-[var(--text-secondary)]">
            Camera-based scanning needs a QR encoder plus the device-link approval flow. The pairing-code flow is fully
            working today; QR scanning is tracked as PLANNED.
          </p>
        </div>
        <Note tone="warn">
          Do not attempt to scan a QR code from this screen yet — it is a status page, not a working scanner.
        </Note>
        <Link className="text-[13px] font-semibold text-[var(--primary)]" href="/auth/device-link/code">
          Use a pairing code instead
        </Link>
      </div>
    </Page>
  )
}
