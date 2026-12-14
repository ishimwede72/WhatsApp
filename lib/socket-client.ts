'use client'
import { io, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '@/lib/realtime/events'
import { api } from '@/lib/api/client'

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>

let socket: AppSocket | null = null
let connecting: Promise<AppSocket> | null = null

/**
 * One socket per tab. The handshake uses a short-lived ticket (never the session cookie),
 * and a refresh timer reconnects before the ticket expires.
 */
export async function getSocket(): Promise<AppSocket> {
  if (socket?.connected) return socket
  if (connecting) return connecting
  connecting = (async () => {
    const { data } = await api.post<{ ticket: string }>('/api/auth/socket-ticket')
    const instance: AppSocket = io({
      path: '/socket.io',
      auth: { ticket: data.ticket },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 8000,
    })
    socket = instance
    instance.on('connect_error', (error) => {
      if (error.message === 'unauthorized') {
        // Ticket expired: mint a new one and retry once.
        instance.disconnect()
        socket = null
        connecting = null
      }
    })
    return instance
  })()
  try {
    return await connecting
  } finally {
    connecting = null
  }
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}

export function peekSocket() {
  return socket
}
