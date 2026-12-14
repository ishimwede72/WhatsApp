'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Mic, MicOff, PhoneOff, Video as VideoIcon, VideoOff, MonitorUp } from 'lucide-react'
import { Button, Spinner, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { getSocket, type AppSocket } from '@/lib/socket-client'
import { CallControls } from './call-controls'
import { cn } from '@/lib/utils/cn'

type Participant = { id: string; name: string }

type SignalPayload = { callId: string; fromUserId: string; data: unknown }

/**
 * Real WebRTC mesh: every participant connects directly to every other participant.
 * Signaling rides on the existing Socket.IO connection; media never touches the server.
 * Multi-party beyond 4 people is deliberately refused by the API (mesh does not scale).
 */
export function CallRoom({
  callId,
  code,
  mode = 'video',
  iceServers = [],
  participants = [],
}: {
  callId?: string
  code?: string
  mode?: 'voice' | 'video'
  iceServers?: RTCIceServer[]
  participants?: Participant[]
}) {
  const router = useRouter()
  const [phase, setPhase] = React.useState<'idle' | 'joining' | 'connected' | 'ended'>('idle')
  const [activeCallId, setActiveCallId] = React.useState<string | null>(callId ?? null)
  const [muted, setMuted] = React.useState(false)
  const [cameraOn, setCameraOn] = React.useState(mode === 'video')
  const [remoteStreams, setRemoteStreams] = React.useState<{ userId: string; name: string; stream: MediaStream }[]>([])
  const [error, setError] = React.useState<string | null>(null)

  const localStreamRef = React.useRef<MediaStream | null>(null)
  const localVideoRef = React.useRef<HTMLVideoElement>(null)
  const peersRef = React.useRef(new Map<string, RTCPeerConnection>())
  const namesRef = React.useRef(new Map<string, string>())
  const pendingCandidates = React.useRef(new Map<string, RTCIceCandidateInit[]>())

  React.useEffect(() => {
    for (const p of participants) namesRef.current.set(p.id, p.name)
  }, [participants])

  /** ICE configuration comes from the server when the call starts; a STUN fallback keeps local
   *  calls working when no TURN server is configured. */
  const iceRef = React.useRef<RTCConfiguration>({
    iceServers: iceServers.length ? iceServers : [{ urls: 'stun:stun.l.google.com:19302' }],
  })
  React.useEffect(() => {
    if (iceServers.length) iceRef.current = { iceServers }
  }, [iceServers])

  const attachLocal = React.useCallback((stream: MediaStream) => {
    if (localVideoRef.current) localVideoRef.current.srcObject = stream
  }, [])

  const createPeer = React.useCallback(
    (peerId: string, socket: AppSocket, activeId: string) => {
      const existing = peersRef.current.get(peerId)
      if (existing) return existing
      const pc = new RTCPeerConnection(iceRef.current)
      peersRef.current.set(peerId, pc)

      localStreamRef.current?.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current!))

      pc.onicecandidate = (event) => {
        if (event.candidate) socket.emit('call:signal', { callId: activeId, targetUserId: peerId, data: { candidate: event.candidate } })
      }
      pc.ontrack = (event) => {
        const [stream] = event.streams
        setRemoteStreams((prev) => {
          const name = namesRef.current.get(peerId) ?? 'Participant'
          const next = prev.filter((item) => item.userId !== peerId)
          return [...next, { userId: peerId, name, stream }]
        })
      }
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          setRemoteStreams((prev) => prev.filter((item) => item.userId !== peerId))
        }
      }
      return pc
    },
    [],
  )

  const join = React.useCallback(async () => {
    setError(null)
    setPhase('joining')
    try {
      let activeId = activeCallId
      if (!activeId) {
        const res = await api.post<{ callId: string; iceServers: RTCIceServer[] }>('/api/calls', {
          type: mode,
          linkCode: code,
        })
        activeId = res.data.callId
        if (res.data.iceServers.length) iceRef.current = { iceServers: res.data.iceServers }
        setActiveCallId(activeId)
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      })
      localStreamRef.current = stream
      attachLocal(stream)

      const socket = await getSocket()
      if (activeId) await api.patch(`/api/calls/${activeId}`, { action: 'accept' }).catch(() => undefined)

      socket.on('call:signal', async (payload: SignalPayload) => {
        if (!activeId || payload.callId !== activeId) return
        const { fromUserId, data } = payload
        const signal = data as { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
        const pc = createPeer(fromUserId, socket, activeId)
        if (signal.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp))
          for (const candidate of pendingCandidates.current.get(fromUserId) ?? []) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate))
          }
          pendingCandidates.current.delete(fromUserId)
          if (signal.sdp.type === 'offer') {
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            socket.emit('call:signal', { callId: activeId, targetUserId: fromUserId, data: { sdp: pc.localDescription } })
          }
        } else if (signal.candidate) {
          if (pc.remoteDescription) await pc.addIceCandidate(new RTCIceCandidate(signal.candidate))
          else pendingCandidates.current.set(fromUserId, [...(pendingCandidates.current.get(fromUserId) ?? []), signal.candidate])
        }
      })

      socket.on('call:participant:joined', async (payload: { callId: string; participant: { userId: string; name: string } }) => {
        if (!activeId || payload.callId !== activeId) return
        const peerId = payload.participant.userId
        namesRef.current.set(peerId, payload.participant.name)
        const pc = createPeer(peerId, socket, activeId)
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        socket.emit('call:signal', { callId: activeId, targetUserId: peerId, data: { sdp: pc.localDescription } })
      })

      socket.on('call:participant:left', (payload: { callId: string; userId: string }) => {
        const pc = peersRef.current.get(payload.userId)
        pc?.close()
        peersRef.current.delete(payload.userId)
        setRemoteStreams((prev) => prev.filter((item) => item.userId !== payload.userId))
      })

      socket.emit('call:join', { callId: activeId })
      setPhase('connected')
    } catch (err) {
      const message =
        err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
          ? 'Permission denied. Allow microphone (and camera) access in your browser, then try again.'
          : errorMessage(err)
      setError(message)
      setPhase('idle')
      toast(message, 'error')
    }
  }, [activeCallId, attachLocal, code, createPeer, mode])

  function cleanup() {
    for (const pc of peersRef.current.values()) pc.close()
    peersRef.current.clear()
    localStreamRef.current?.getTracks().forEach((track) => track.stop())
    localStreamRef.current = null
    setRemoteStreams([])
  }

  React.useEffect(() => cleanup, [])

  async function hangUp() {
    if (activeCallId) await api.patch(`/api/calls/${activeCallId}`, { action: 'end' }).catch(() => undefined)
    cleanup()
    setPhase('ended')
    router.push('/app/calls')
  }

  function toggleMute() {
    const next = !muted
    localStreamRef.current?.getAudioTracks().forEach((track) => (track.enabled = !next))
    setMuted(next)
    if (activeCallId) void api.patch(`/api/calls/${activeCallId}`, { action: next ? 'mute' : 'unmute' }).catch(() => undefined)
  }

  function toggleCamera() {
    const next = !cameraOn
    localStreamRef.current?.getVideoTracks().forEach((track) => (track.enabled = next))
    setCameraOn(next)
    if (activeCallId) void api.patch(`/api/calls/${activeCallId}`, { action: next ? 'video-on' : 'video-off' }).catch(() => undefined)
  }

  async function shareScreen() {
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const track = display.getVideoTracks()[0]
      if (!track) return
      for (const pc of peersRef.current.values()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
        await sender?.replaceTrack(track)
      }
      track.onended = () => {
        const camera = localStreamRef.current?.getVideoTracks()[0]
        for (const pc of peersRef.current.values()) {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
          if (camera) void sender?.replaceTrack(camera)
        }
      }
    } catch {
      toast('Screen sharing was cancelled or blocked', 'error')
    }
  }

  if (phase === 'idle' || phase === 'joining') {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <p className="text-[14px] font-semibold">{code ? `Room ${code}` : mode === 'video' ? 'Video call' : 'Voice call'}</p>
        <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-[var(--text-secondary)]">
          Camera and microphone stay on your device. Only signalling data reaches the server.
        </p>
        <Button className="mt-4" onClick={join} loading={phase === 'joining'}>
          {phase === 'joining' ? 'Requesting devices…' : 'Join now'}
        </Button>
        {error ? <p className="mt-3 text-[12.5px] text-[var(--error)]">{error}</p> : null}
      </div>
    )
  }

  if (phase === 'ended') {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <p className="text-[14px] font-semibold">Call ended</p>
        <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">Media tracks were stopped on this device.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className={cn('relative overflow-hidden rounded-[var(--radius-lg)] bg-black', mode === 'video' ? 'aspect-video' : 'h-40')}>
        <video ref={localVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
        <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">You</span>
        {muted ? (
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">muted</span>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {remoteStreams.map((remote) => (
          <RemoteTile key={remote.userId} stream={remote.stream} name={remote.name} />
        ))}
        {remoteStreams.length === 0 ? (
          <p className="col-span-full flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)]">
            <Spinner label="Waiting for others" />
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant={muted ? 'danger' : 'outline'} onClick={toggleMute} aria-pressed={muted}>
          {muted ? <MicOff className="mr-1.5 h-4 w-4" aria-hidden /> : <Mic className="mr-1.5 h-4 w-4" aria-hidden />}
          {muted ? 'Unmute' : 'Mute'}
        </Button>
        {mode === 'video' ? (
          <Button variant="outline" onClick={toggleCamera} aria-pressed={!cameraOn}>
            {cameraOn ? <VideoIcon className="mr-1.5 h-4 w-4" aria-hidden /> : <VideoOff className="mr-1.5 h-4 w-4" aria-hidden />}
            {cameraOn ? 'Camera on' : 'Camera off'}
          </Button>
        ) : null}
        <Button variant="outline" onClick={shareScreen}>
          <MonitorUp className="mr-1.5 h-4 w-4" aria-hidden /> Share screen
        </Button>
        <Button variant="danger" onClick={hangUp}>
          <PhoneOff className="mr-1.5 h-4 w-4" aria-hidden /> End call
        </Button>
      </div>
      <CallControls callId={activeCallId} compact />
    </div>
  )
}

function RemoteTile({ stream, name }: { stream: MediaStream; name: string }) {
  const ref = React.useRef<HTMLVideoElement>(null)
  React.useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-md)] bg-black">
      <video ref={ref} autoPlay playsInline className="h-32 w-full object-cover" />
      <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">{name}</span>
    </div>
  )
}
