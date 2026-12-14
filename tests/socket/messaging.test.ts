import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { io, type Socket } from 'socket.io-client'
import { spawn, type ChildProcess } from 'node:child_process'
import { apiPost, apiGet, resetRateLimits } from '../helpers/http'

const BASE = 'http://127.0.0.1:3111'

async function login(identifier: string, password: string) {
  const { status, json, cookie } = await apiPost(`${BASE}/api/auth/login`, { identifier, password })
  if (status !== 200) throw new Error(`login failed ${status} ${JSON.stringify(json)}`)
  return cookie
}

async function ticket(cookie: string) {
  const { json } = await apiPost(`${BASE}/api/auth/socket-ticket`, {}, cookie)
  return (json as { data: { ticket: string } }).data.ticket
}

function connect(t: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(BASE, { auth: { ticket: t }, transports: ['websocket'], reconnection: false })
    socket.on('connect', () => resolve(socket))
    socket.on('connect_error', reject)
    setTimeout(() => reject(new Error('socket connect timeout')), 10_000)
  })
}

let server: ChildProcess | null = null

beforeAll(async () => {
  server = spawn('node', ['--import', 'tsx', 'server.ts'], {
    env: { ...process.env, PORT: '3111', NODE_ENV: 'test', JOBS_INLINE: 'false', LOG_LEVEL: 'error' },
    stdio: 'ignore',
  })
  // wait for the port
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`)
      if (res.ok) return
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('server did not start')
}, 60_000)

afterAll(() => {
  server?.kill('SIGTERM')
})

describe('socket contract', () => {
  it('rejects connections without a valid ticket', async () => {
    await expect(connect('bogus.ticket')).rejects.toBeTruthy()
  })

  it('delivers a message between two authenticated participants and updates receipts', async () => {
    const aminaCookie = await login('amina@oryxchat.dev', 'OryxDemo!234')
    const kwameCookie = await login('kwame@oryxchat.dev', 'OryxDemo!234')
    const conversations = await apiGet(`${BASE}/api/conversations`, aminaCookie)
    const list = (conversations.json as { data: { id: string; title: string }[] }).data
    const withKwame = list.find((c) => c.title === 'Kwame Mensah')!
    expect(withKwame).toBeTruthy()

    const amina = await connect(await ticket(aminaCookie))
    const kwame = await connect(await ticket(kwameCookie))
    const subA = await new Promise<{ ok: boolean }>((resolve) =>
      amina.emit('conversation:subscribe', { conversationId: withKwame.id }, resolve),
    )
    const subK = await new Promise<{ ok: boolean }>((resolve) =>
      kwame.emit('conversation:subscribe', { conversationId: withKwame.id }, resolve),
    )
    expect(subA.ok).toBe(true)
    expect(subK.ok).toBe(true)

    const received = new Promise<{ message: { id: string; content: string } }>((resolve) =>
      kwame.once('message:new', resolve as never),
    )
    const ack = await new Promise<{ ok: boolean; message?: { content: string } }>((resolve) =>
      amina.emit(
        'message:send',
        { conversationId: withKwame.id, content: 'socket round trip', clientNonce: crypto.randomUUID() },
        resolve,
      ),
    )
    expect(ack.ok).toBe(true)
    const event = await received
    expect(event.message.content).toBe('socket round trip')

    const read = new Promise<{ messageIds: string[]; userId: string }>((resolve) =>
      amina.once('message:read', resolve as never),
    )
    kwame.emit('message:read', { conversationId: withKwame.id, messageIds: [event.message.id] })
    const readEvent = await read
    expect(readEvent.messageIds).toContain(event.message.id)

    amina.disconnect()
    kwame.disconnect()
  }, 30_000)

  it('refuses to subscribe a non-participant to a private conversation', async () => {
    await resetRateLimits(BASE)
    const nadiaCookie = await login('nadia@oryxchat.dev', 'OryxDemo!234')
    const aminaCookie = await login('amina@oryxchat.dev', 'OryxDemo!234')
    const conversations = await apiGet(`${BASE}/api/conversations`, aminaCookie)
    const list = (conversations.json as { data: { id: string; title: string }[] }).data
    const withKwame = list.find((c) => c.title === 'Kwame Mensah')!
    const nadiaTicket = await ticket(nadiaCookie)
    const nadia = await connect(nadiaTicket)
    const errors: { code: string }[] = []
    nadia.on('error', (e) => errors.push(e))
    const ack = await new Promise<{ ok: boolean; error?: string } | 'timeout'>((resolve) => {
      nadia.timeout(8000).emit('conversation:subscribe', { conversationId: withKwame.id }, (err: Error | null, res: never) => {
        if (err) return resolve('timeout')
        resolve(res)
      })
    })
    if (ack === 'timeout') throw new Error('socket did not acknowledge the subscribe attempt')
    expect(ack.ok).toBe(false)
    expect(errors[0]?.code).toBe('forbidden')
    nadia.disconnect()
  }, 30_000)
})
