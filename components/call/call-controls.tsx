'use client'

import * as React from 'react'
import { Button, Select, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

/** Device selection + call state controls shared by the call room and call settings. */
export function CallControls({ callId, compact }: { callId: string | null; compact?: boolean }) {
  const [devices, setDevices] = React.useState<MediaDeviceInfo[]>([])
  const [blocked, setBlocked] = React.useState(false)
  const [pending, setPending] = React.useState(false)

  React.useEffect(() => {
    navigator.mediaDevices
      ?.enumerateDevices()
      .then((list) => setDevices(list.filter((d) => d.kind === 'audioinput' || d.kind === 'videoinput')))
      .catch(() => setBlocked(true))
  }, [])

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {blocked ? (
        <p className="text-[12px] text-[var(--warning)]">Device labels are hidden until you grant microphone permission.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-[11.5px] text-[var(--text-secondary)]">
            Microphone
            <Select aria-label="Microphone" className="mt-1" disabled={!devices.some((d) => d.kind === 'audioinput')}>
              {devices.filter((d) => d.kind === 'audioinput').map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${i + 1}`}</option>
              ))}
              {!devices.some((d) => d.kind === 'audioinput') ? <option>No microphone found</option> : null}
            </Select>
          </label>
          <label className="text-[11.5px] text-[var(--text-secondary)]">
            Camera
            <Select aria-label="Camera" className="mt-1" disabled={!devices.some((d) => d.kind === 'videoinput')}>
              {devices.filter((d) => d.kind === 'videoinput').map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>
              ))}
              {!devices.some((d) => d.kind === 'videoinput') ? <option>No camera found</option> : null}
            </Select>
          </label>
        </div>
      )}
      {callId ? (
        <Button
          size="sm"
          variant="outline"
          loading={pending}
          onClick={async () => {
            setPending(true)
            try {
              await api.patch(`/api/calls/${callId}`, { action: 'end' })
              toast('Call ended', 'success')
            } catch (error) {
              toast(errorMessage(error), 'error')
            } finally {
              setPending(false)
            }
          }}
        >
          End call from here
        </Button>
      ) : null}
    </div>
  )
}
