import { DeviceLinkPanel } from '@/components/auth/device-link-panel'

export const metadata = { title: 'Scan to log in' }

export default async function DeviceLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>
}) {
  const { code } = await searchParams
  // A QR scan opens this exact URL with ?code=… — show the confirmation step for it.
  return <DeviceLinkPanel initialTab={code ? 'code' : 'scan'} initialCode={code} />
}
