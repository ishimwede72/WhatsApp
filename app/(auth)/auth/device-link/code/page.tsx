import { DeviceLinkPanel } from '@/components/auth/device-link-panel'

export const metadata = { title: 'Enter a pairing code' }

export default function DeviceLinkCodePage() {
  return <DeviceLinkPanel initialTab="code" />
}
