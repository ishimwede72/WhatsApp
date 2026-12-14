import Link from 'next/link'
import { Image as ImageIcon, Type, Video } from 'lucide-react'
import { Rows, Row, Panel, Note } from '@/components/layout/page'
import { Page } from '@/components/layout/page'

export const metadata = { title: 'Create status' }

export default function CreateStatusPage() {
  return (
    <Page title="Create status" back={{ href: '/app/updates', label: 'updates' }}>
      <div className="space-y-4">
        <Rows>
          <Row icon={<Type className="h-4 w-4" aria-hidden />} title="Text status" description="A coloured card with up to 700 characters" href="/app/updates/create/text" />
          <Row icon={<ImageIcon className="h-4 w-4" aria-hidden />} title="Photo status" description="JPEG, PNG or WebP with an optional caption" href="/app/updates/create/photo" />
          <Row icon={<Video className="h-4 w-4" aria-hidden />} title="Video status" description="Short clip with an optional caption" href="/app/updates/create/video" />
        </Rows>
        <Panel title="Audience">
          <p className="text-[13px] text-[var(--text-secondary)]">
            Pick who can see each status when you publish it. The default audience is set in{' '}
            <Link className="font-semibold text-[var(--primary)]" href="/app/updates/privacy">status privacy</Link>.
          </p>
        </Panel>
        <Note>Media is stored on the configured storage driver and served through signed URLs; it is not embedded in the page.</Note>
      </div>
    </Page>
  )
}
