'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FormField, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CommunityPollCreator({ communityId }: { communityId: string }) {
  const router = useRouter()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [pending, setPending] = useState(false)
  const cleaned = options.map((o) => o.trim()).filter(Boolean)

  return (
    <div className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-[13.5px] font-medium">Create a poll</p>
      <FormField label="Question" htmlFor="poll-question"><Input id="poll-question" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} /></FormField>
      {options.map((option, index) => (
        <FormField key={index} label={`Option ${index + 1}`} htmlFor={`poll-option-${index}`}>
          <Input id={`poll-option-${index}`} value={option} onChange={(e) => setOptions((prev) => prev.map((o, i) => (i === index ? e.target.value : o)))} maxLength={120} />
        </FormField>
      ))}
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setOptions((prev) => [...prev, ''])} disabled={options.length >= 6}>Add option</Button>
        <Button
          loading={pending}
          disabled={!question.trim() || cleaned.length < 2}
          onClick={async () => {
            setPending(true)
            try {
              await api.post(`/api/communities/${communityId}/polls`, { question, options: cleaned })
              setQuestion('')
              setOptions(['', ''])
              toast('Poll created', 'success')
              router.refresh()
            } catch (error) {
              toast(errorMessage(error), 'error')
            } finally {
              setPending(false)
            }
          }}
        >
          Create poll
        </Button>
      </div>
    </div>
  )
}
