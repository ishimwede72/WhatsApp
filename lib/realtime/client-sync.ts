'use client'
import { getSocket } from '@/lib/socket-client'
import { useSession } from '@/stores/session'
import { api } from '@/lib/api/client'

/**
 * Connects the socket and mirrors connection state into the store. Also refreshes the
 * session user so a page rendered before login has correct identity.
 */
export async function setupSocketSync(): Promise<void> {
  try {
    const socket = await getSocket()
    const store = useSession.getState()
    store.setConnected(socket.connected)
    socket.off('connect').on('connect', () => store.setConnected(true))
    socket.off('disconnect').on('disconnect', () => store.setConnected(false))
    const { data } = await api.get<{ user: unknown }>('/api/auth/session')
    if (data?.user) useSession.setState({ user: data.user as never })
  } catch {
    useSession.getState().setConnected(false)
  }
}
