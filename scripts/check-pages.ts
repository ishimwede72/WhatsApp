/**
 * Renders every application route against a running server and reports status codes.
 * Authenticated routes are hit with a real session cookie; dynamic segments are filled from
 * live API data. Usage: BASE=http://127.0.0.1:3000 node --import tsx scripts/check-pages.ts
 */
import { readFileSync } from 'node:fs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:3000'
const EMAIL = process.env.SMOKE_EMAIL ?? 'amina@oryxchat.dev'
const PASSWORD = process.env.SMOKE_PASSWORD ?? 'OryxDemo!234'

let cookie = ''
let failures = 0
let checked = 0

async function get(path: string) {
  const res = await fetch(`${BASE}${path}`, { headers: cookie ? { cookie } : {}, redirect: 'manual' })
  return res
}

async function json<T = any>(path: string): Promise<T | null> {
  const res = await get(path)
  if (!res.ok) return null
  const body = (await res.json().catch(() => null)) as { data?: T } | null
  return body?.data ?? null
}

function check(path: string, res: Response) {
  checked++
  if (res.status >= 400) {
    failures++
    console.log(`FAIL ${path} -> ${res.status}`)
  }
}

async function main() {
  const login = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ identifier: EMAIL, password: PASSWORD }),
  })
  cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]
  if (!login.ok || !cookie) throw new Error('login failed')

  const session = await json<{ user: { id: string } }>('/api/auth/session')
  const meId = session!.user.id

  // Resolve dynamic ids from real data.
  const conversations = (await json<{ id: string; title: string; type: string }[]>('/api/conversations')) ?? []
  const conversationId = conversations[0]?.id
  const messagePage = conversationId
    ? await json<{ id: string }[] | { items: { id: string }[] }>(`/api/messages?conversationId=${conversationId}&limit=1`)
    : null
  const messageId = Array.isArray(messagePage) ? messagePage[0]?.id : messagePage?.items?.[0]?.id
  const groups = (await json<{ id: string }[]>('/api/groups')) ?? []
  const channels = (await json<{ id: string }[]>('/api/channels?scope=following')) ?? []
  const communities = (await json<{ id: string }[]>('/api/communities')) ?? []
  const statuses = (await json<{ id: string }[]>('/api/status')) ?? []
  const contacts = (await json<{ id: string; contactUserId: string }[]>('/api/contacts')) ?? []
  const recipients = (await json<{ id: string }[]>('/api/users?q=a')) ?? []
  const calls = (await json<{ id: string }[]>('/api/calls')) ?? []
  const devices = (await json<{ id: string }[]>('/api/devices')) ?? []
  const products = (await json<{ id: string }[]>('/api/business/products')) ?? []
  const mediaLibrary = await json<{ id: string }[]>('/api/media')
  const media = Array.isArray(mediaLibrary) ? mediaLibrary : []
  const notifications = (await json<{ id: string }[]>('/api/notifications')) ?? []

  const fill = (route: string): string | null => {
    const map: Record<string, string | undefined> = {
      conversationId,
      messageId,
      groupId: groups[0]?.id,
      channelId: channels[0]?.id,
      communityId: communities[0]?.id,
      statusId: statuses[0]?.id,
      contactId: contacts[0]?.id,
      userId: contacts[0]?.contactUserId ?? recipients[0]?.id ?? meId,
      callId: calls[0]?.id,
      deviceId: devices[0]?.id,
      productId: products[0]?.id,
      mediaId: media[0]?.id,
      notificationId: notifications[0]?.id,
    }
    let missing = false
    const path = route.replace(/\[([^\]]+)\]/g, (_, name: string) => {
      const value = map[name]
      if (!value) missing = true
      return value ?? '00000000-0000-0000-0000-000000000000'
    })
    return missing ? null : path
  }

  const manifest = readFileSync('docs/routes.md', 'utf8')
  const routes = [...manifest.matchAll(/^\| `(\/[^`]*)`/gm)].map((m) => m[1]!)
  const pages = routes.filter((route) => !route.startsWith('/api/'))

  for (const route of pages) {
    if (route === '/error' || route === '/not-found') continue // rendered by Next on failure only
    const path = fill(route)
    if (!path) {
      console.log(`skip ${route} (no sample id)`)
      continue
    }
    check(path, await get(path))
  }

  // A missing route must render the not-found page, not crash.
  const missing = await get('/app/definitely-not-a-real-page')
  checked++
  if (missing.status !== 404) {
    failures++
    console.log(`FAIL 404 handling -> ${missing.status}`)
  }

  console.log(`\n${checked} page requests, ${failures} failure(s)`)
  process.exit(failures ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
