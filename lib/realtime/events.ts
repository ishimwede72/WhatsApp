/** Shared socket contract. Imported by both client and server so a mismatch cannot compile. */
import type { MessageDTO } from '@/lib/services/messages'

export type Presence = 'online' | 'away' | 'offline'

export type ServerToClientEvents = {
  'message:new': (payload: { conversationId: string; message: MessageDTO; tempId?: string }) => void
  'message:delivered': (payload: { conversationId: string; messageIds: string[]; userId: string; at: string }) => void
  'message:read': (payload: { conversationId: string; messageIds: string[]; userId: string; readAt: string }) => void
  'message:edited': (payload: { conversationId: string; message: MessageDTO }) => void
  'message:deleted': (payload: { conversationId: string; messageId: string; forEveryone: boolean }) => void
  'message:reacted': (payload: { conversationId: string; messageId: string; userId: string; emoji: string; action: 'add' | 'remove' }) => void
  'message:typing': (payload: { conversationId: string; userId: string; name: string }) => void
  'message:typing:stop': (payload: { conversationId: string; userId: string }) => void
  'user:online': (payload: { userId: string }) => void
  'user:offline': (payload: { userId: string; lastSeenAt: string }) => void
  'presence:update': (payload: { userId: string; presence: Presence }) => void
  'conversation:created': (payload: { conversationId: string }) => void
  'conversation:updated': (payload: { conversationId: string }) => void
  'group:created': (payload: { groupId: string; conversationId: string }) => void
  'group:member:added': (payload: { groupId: string; userId: string; by: string }) => void
  'group:member:removed': (payload: { groupId: string; userId: string; by: string }) => void
  'status:created': (payload: { statusId: string; userId: string }) => void
  'status:viewed': (payload: { statusId: string; viewerId: string }) => void
  'notification:new': (payload: { id: string; type: string; title: string; body?: string | null; data?: Record<string, unknown> }) => void
  'call:incoming': (payload: { callId: string; conversationId: string | null; from: { id: string; name: string }; type: 'voice' | 'video' }) => void
  'call:accepted': (payload: { callId: string; userId: string }) => void
  'call:rejected': (payload: { callId: string; userId: string }) => void
  'call:ended': (payload: { callId: string; userId: string; reason?: string }) => void
  'call:signal': (payload: { callId: string; fromUserId: string; data: unknown }) => void
  'call:participant:joined': (payload: { callId: string; participant: { userId: string; name: string } }) => void
  'call:participant:left': (payload: { callId: string; userId: string }) => void
  error: (payload: { code: string; message: string }) => void
}

export type ClientToServerEvents = {
  'conversation:subscribe': (payload: { conversationId: string }, ack?: (res: { ok: boolean; error?: string }) => void) => void
  'conversation:unsubscribe': (payload: { conversationId: string }, ack?: (res: { ok: boolean }) => void) => void
  'message:send': (
    payload: {
      conversationId: string
      content?: string
      type?: string
      clientNonce: string
      replyToId?: string
      attachmentIds?: string[]
    },
    ack?: (res: { ok: boolean; message?: MessageDTO; error?: string }) => void,
  ) => void
  'message:typing': (payload: { conversationId: string }) => void
  'message:typing:stop': (payload: { conversationId: string }) => void
  'message:delivered': (payload: { conversationId: string; messageIds: string[] }) => void
  'message:read': (payload: { conversationId: string; messageIds: string[] }) => void
  'call:join': (payload: { callId: string }, ack?: (res: { ok: boolean; error?: string }) => void) => void
  'call:leave': (payload: { callId: string }) => void
  'call:signal': (payload: { callId: string; targetUserId: string; data: unknown }) => void
  'presence:ping': () => void
}

export const SOCKET_PATH = '/socket.io'
