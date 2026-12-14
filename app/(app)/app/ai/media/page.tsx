import { ComingSoon } from '@/components/layout/coming-soon'

export const metadata = { title: 'Assistant media' }

export default function AiMediaPage() {
  return (
    <ComingSoon
      title="Assistant media tools"
      description="Transcribe voice notes and describe images"
      state="PLANNED"
      back={{ href: '/app/ai', label: 'assistant' }}
      plan={[
        'Route voice notes through a speech-to-text provider with per-user consent',
        'Add image description using a vision-capable model',
        'Store derived text with a link back to the original media',
        'Never send media to a provider unless the operator configured one',
      ]}
    />
  )
}
