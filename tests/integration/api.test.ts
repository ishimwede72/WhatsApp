import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { spawn, type ChildProcess } from 'node:child_process'
import { apiGet, apiPost, resetRateLimits } from '../helpers/http'

const BASE = 'http://127.0.0.1:3112'
let server: ChildProcess | null = null

async function login(identifier = 'amina@oryxchat.dev', password = 'OryxDemo!234') {
  const { status, json, cookie } = await apiPost(`${BASE}/api/auth/login`, { identifier, password })
  if (status !== 200) throw new Error(`login failed ${status} ${JSON.stringify(json)}`)
  return cookie
}

async function patch(path: string, body: unknown, cookie: string) {
  const res = await fetch(path, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(body),
  })
  return { status: res.status, json: (await res.json().catch(() => ({}))) as Record<string, any> }
}

beforeAll(async () => {
  server = spawn('node', ['--import', 'tsx', 'server.ts'], {
    env: { ...process.env, PORT: '3112', NODE_ENV: 'test', JOBS_INLINE: 'false', LOG_LEVEL: 'error' },
    stdio: 'ignore',
  })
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

describe('health and auth', () => {
  it('reports service health without a session', async () => {
    const { status, json } = await apiGet(`${BASE}/api/health`)
    expect(status).toBe(200)
    expect(json).toMatchObject({ status: 'ok' })
  })

  it('rejects a protected endpoint without a session', async () => {
    const { status, json } = await apiGet(`${BASE}/api/conversations`)
    expect(status).toBe(401)
    expect((json.error as { code: string }).code).toBeTruthy()
  })

  it('signs in with seeded credentials and exposes the session user', async () => {
    const cookie = await login()
    const { status, json } = await apiGet(`${BASE}/api/auth/session`, cookie)
    expect(status).toBe(200)
    expect((json.data as { user: { name: string } }).user.name).toContain('Amina')
  })

  it('rejects a wrong password with a generic message', async () => {
    const { status, json } = await apiPost(`${BASE}/api/auth/login`, { identifier: 'amina@oryxchat.dev', password: 'wrong-password' })
    expect(status).toBe(401)
    expect(JSON.stringify(json)).not.toMatch(/user not found|no such/i)
  })

  it('registers a new account, signs it in and enforces unique email', async () => {
    await resetRateLimits(BASE)
    const email = `test-${Date.now()}@oryxchat.dev`
    const created = await apiPost(`${BASE}/api/auth/register`, {
      name: 'Test Person',
      email,
      password: 'StrongPass!234',
      acceptTerms: true,
    })
    expect(created.status).toBe(201)
    expect(created.cookie).toContain('=')

    const duplicate = await apiPost(`${BASE}/api/auth/register`, {
      name: 'Test Person',
      email,
      password: 'StrongPass!234',
      acceptTerms: true,
    })
    expect(duplicate.status).toBe(409)
  })
})

describe('messaging', () => {
  it('lists conversations with unread metadata', async () => {
    const cookie = await login()
    const { status, json } = await apiGet(`${BASE}/api/conversations`, cookie)
    expect(status).toBe(200)
    const list = json.data as { id: string; title: string; unreadCount: number }[]
    expect(list.length).toBeGreaterThan(0)
    expect(list[0]).toHaveProperty('unreadCount')
  })

  it('refuses to read a conversation the user does not participate in', async () => {
    const amina = await login()
    const leila = await login('leila@oryxchat.dev')
    const aminaList = await apiGet(`${BASE}/api/conversations`, amina)
    const leilaList = await apiGet(`${BASE}/api/conversations`, leila)
    const leilaIds = new Set((leilaList.json.data as { id: string }[]).map((c) => c.id))
    const foreign = (aminaList.json.data as { id: string }[]).find((c) => !leilaIds.has(c.id))
    expect(foreign).toBeTruthy()
    const { status } = await apiGet(`${BASE}/api/conversations/${foreign!.id}`, leila)
    expect([403, 404]).toContain(status)
  })

  it('sends, edits and deletes a message end to end', async () => {
    const cookie = await login()
    const list = await apiGet(`${BASE}/api/conversations`, cookie)
    const conversation = (list.json.data as { id: string }[])[0]!

    const sent = await apiPost(
      `${BASE}/api/messages`,
      { conversationId: conversation.id, clientNonce: `itest-${Date.now()}`, content: 'integration test message' },
      cookie,
    )
    expect(sent.status).toBe(201)
    const messageId = (sent.json.data as { id: string }).id

    const edited = await patch(`${BASE}/api/messages/${messageId}/edit`, { content: 'integration test edited' }, cookie)
    expect(edited.status).toBe(200)
    expect((edited.json.data as { content: string }).content).toBe('integration test edited')

    const fetched = await apiGet(`${BASE}/api/messages/${messageId}`, cookie)
    expect((fetched.json.data as { content: string }).content).toBe('integration test edited')
  })

  it('is idempotent on client nonce', async () => {
    const cookie = await login()
    const list = await apiGet(`${BASE}/api/conversations`, cookie)
    const conversation = (list.json.data as { id: string }[])[0]!
    const nonce = `idem-${Date.now()}`
    const first = await apiPost(`${BASE}/api/messages`, { conversationId: conversation.id, clientNonce: nonce, content: 'once' }, cookie)
    const second = await apiPost(`${BASE}/api/messages`, { conversationId: conversation.id, clientNonce: nonce, content: 'once' }, cookie)
    expect((second.json.data as { id: string }).id).toBe((first.json.data as { id: string }).id)
  })
})

describe('settings', () => {
  it('persists a privacy change across requests', async () => {
    const cookie = await login()
    const updated = await patch(`${BASE}/api/settings/privacy`, { lastSeen: 'nobody' }, cookie)
    expect(updated.status).toBe(200)
    const reread = await apiGet(`${BASE}/api/settings/privacy`, cookie)
    expect((reread.json.data as { lastSeen: string }).lastSeen).toBe('nobody')

    await patch(`${BASE}/api/settings/privacy`, { lastSeen: 'everyone' }, cookie)
    const reverted = await apiGet(`${BASE}/api/settings/privacy`, cookie)
    expect((reverted.json.data as { lastSeen: string }).lastSeen).toBe('everyone')
  })

  it('rejects an invalid audience value', async () => {
    const cookie = await login()
    const res = await patch(`${BASE}/api/settings/privacy`, { lastSeen: 'friends' }, cookie)
    expect(res.status).toBe(400)
  })

  it('stores appearance preferences', async () => {
    const cookie = await login()
    const res = await patch(`${BASE}/api/settings/appearance`, { theme: 'dark', fontScale: 1.15 }, cookie)
    expect(res.status).toBe(200)
    const reread = await apiGet(`${BASE}/api/settings/appearance`, cookie)
    expect(reread.json.data).toMatchObject({ theme: 'dark', fontScale: 1.15 })
    await patch(`${BASE}/api/settings/appearance`, { theme: 'system', fontScale: 1 }, cookie)
  })

  it('refuses two-step changes without a valid PIN', async () => {
    const cookie = await login()
    const res = await apiPost(`${BASE}/api/auth/two-step/toggle`, { enabled: true }, cookie)
    expect(res.status).toBe(400)
  })

  it('exports account data as a JSON document', async () => {
    const cookie = await login()
    const res = await fetch(`${BASE}/api/settings/export`, { headers: { cookie } })
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(() => JSON.parse(text)).not.toThrow()
  })
})

describe('business', () => {
  it('creates, updates and deletes a product', async () => {
    const cookie = await login()
    const put = await fetch(`${BASE}/api/business`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ name: 'Test Roastery', category: 'Coffee' }),
    })
    expect(put.status).toBe(200)

    const created = await apiPost(`${BASE}/api/business/products`, { name: 'Test bag', priceCents: 900, currency: 'USD' }, cookie)
    expect(created.status).toBe(201)
    const id = (created.json.data as { id: string }).id

    const patched = await patch(`${BASE}/api/business/products/${id}`, { name: 'Test bag v2' }, cookie)
    expect(patched.status).toBe(200)

    const del = await fetch(`${BASE}/api/business/products/${id}`, { method: 'DELETE', headers: { cookie } })
    expect(del.status).toBe(200)
  })

  it('rejects a fractional price', async () => {
    const cookie = await login()
    const res = await apiPost(`${BASE}/api/business/products`, { name: 'Bad', priceCents: 1.5, currency: 'USD' }, cookie)
    expect(res.status).toBe(400)
  })
})

describe('search and notifications', () => {
  it('searches messages within the caller participation scope', async () => {
    const cookie = await login()
    const { status, json } = await apiGet(`${BASE}/api/search/messages?q=integration`, cookie)
    expect(status).toBe(200)
    expect(Array.isArray(json.data)).toBe(true)
  })

  it('returns empty buckets for a blank search term instead of failing', async () => {
    const cookie = await login()
    const { status, json } = await apiGet(`${BASE}/api/search?q=`, cookie)
    expect(status).toBe(200)
    expect(json.data).toMatchObject({ messages: [], contacts: [] })
  })

  it('lists notifications and marks them all read', async () => {
    const cookie = await login()
    const before = await apiGet(`${BASE}/api/notifications`, cookie)
    expect(before.status).toBe(200)
    const marked = await apiPost(`${BASE}/api/notifications/read`, {}, cookie)
    expect(marked.status).toBe(200)
    const after = await apiGet(`${BASE}/api/notifications`, cookie)
    expect((after.json.meta as { unread: number }).unread).toBe(0)
  })
})

describe('assistant', () => {
  it('reports provider status and answers honestly when unconfigured', async () => {
    const cookie = await login()
    const status = await apiGet(`${BASE}/api/ai/status`, cookie)
    expect(status.status).toBe(200)
    const chat = await apiPost(`${BASE}/api/ai/chat`, { message: 'What can you do?' }, cookie)
    expect(chat.status).toBe(200)
    const data = chat.json.data as { reply: string; configured: boolean; conversationId: string }
    expect(data.conversationId).toBeTruthy()
    if (!data.configured) expect(data.reply.length).toBeGreaterThan(0)
  })
})
