/**
 * End-to-end smoke test against a running server. Prints one line per endpoint so failures are
 * actionable instead of silent. Usage: BASE=http://127.0.0.1:3000 node --import tsx scripts/smoke.ts
 */
const BASE = process.env.BASE ?? 'http://127.0.0.1:3000'
let cookie = ''
let failures = 0

async function call(method: string, path: string, body?: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) cookie = setCookie.split(/,(?=[^;]+?=)/).map((c) => c.split(';')[0]).join('; ')
  let json: any = null
  try {
    json = await res.json()
  } catch {
    json = null
  }
  return { status: res.status, json }
}

function check(label: string, res: { status: number; json: any }, expect: number | number[] = 200) {
  const okStatus = Array.isArray(expect) ? expect.includes(res.status) : res.status === expect
  if (!okStatus) {
    failures++
    console.log(`FAIL ${label} -> ${res.status} ${JSON.stringify(res.json)?.slice(0, 220)}`)
  } else {
    console.log(`ok   ${label} (${res.status})`)
  }
  return res.json
}

async function main() {
  check('login', await call('POST', '/api/auth/login', { identifier: 'amina@oryxchat.dev', password: 'OryxDemo!234' }))
  const session = check('session', await call('GET', '/api/auth/session'))
  const me = session?.data?.user
  if (!me) throw new Error('no session user')
  console.log(`     signed in as ${me.name}`)

  // users / contacts
  const users = check('users search', await call('GET', '/api/users?q=kw'))
  check('user profile', await call('GET', `/api/users/${users.data[0].id}`))
  check('own settings patch', await call('PATCH', `/api/users/${me.id}/settings`, { theme: 'dark' }))
  const contacts = check('contacts list', await call('GET', '/api/contacts'))
  if (!contacts.data.length) {
    const target = users.data.find((u: any) => u.id !== me.id)
    const added = check('contact add', await call('POST', '/api/contacts', { contactUserId: target.id, name: target.name }))
    check('contact patch', await call('PATCH', `/api/contacts/${added.data.id}`, { isFavorite: true }))
    check('contact get', await call('GET', `/api/contacts/${added.data.id}`))
    check('contact block', await call('POST', `/api/contacts/${added.data.id}/block`))
    check('contact unblock', await call('DELETE', `/api/contacts/${added.data.id}/block`))
    check('contact report', await call('POST', `/api/contacts/${added.data.id}/report`, { reason: 'spam' }), 201)
    check('contact delete', await call('DELETE', `/api/contacts/${added.data.id}`))
  } else {
    const c = contacts.data[0]
    check('contact get', await call('GET', `/api/contacts/${c.id}`))
    check('contact patch', await call('PATCH', `/api/contacts/${c.id}`, { isFavorite: true }))
  }

  // conversations
  const convs = check('conversations', await call('GET', '/api/conversations'))
  const conv = convs.data[0]
  check('conversation get', await call('GET', `/api/conversations/${conv.id}`))
  check('conversation settings', await call('PATCH', `/api/conversations/${conv.id}/settings`, { pinned: true }))
  check('conversation typing', await call('POST', `/api/conversations/${conv.id}/typing`))
  check('conversation media', await call('GET', `/api/conversations/${conv.id}/media`))
  check('conversation links', await call('GET', `/api/conversations/${conv.id}/links`))
  check('conversation pins', await call('GET', `/api/conversations/${conv.id}/pins`))
  check('conversation participants', await call('GET', `/api/conversations/${conv.id}/participants`))
  check('conversation disappearing', await call('GET', `/api/conversations/${conv.id}/disappearing`))
  check('conversation disappearing set', await call('PATCH', `/api/conversations/${conv.id}/disappearing`, { seconds: 0 }))
  check('conversation report', await call('POST', `/api/conversations/${conv.id}/report`, { reason: 'test' }), 201)

  // messages
  const sent = check('message send', await call('POST', '/api/messages', {
    conversationId: conv.id,
    content: 'smoke test message',
    clientNonce: `smoke-${Date.now()}`,
  }), 201)
  const msgId = sent?.data?.message?.id ?? sent?.data?.id
  if (msgId) {
    check('message get', await call('GET', `/api/messages/${msgId}`))
    check('message star', await call('POST', `/api/messages/${msgId}/star`))
    check('message pin', await call('POST', `/api/messages/${msgId}/pin`))
    check('message react', await call('POST', `/api/messages/${msgId}/react`, { emoji: '👍' }))
    check('message edit', await call('PATCH', `/api/messages/${msgId}/edit`, { content: 'edited in smoke test' }))
  }
  check('starred messages', await call('GET', '/api/messages/starred'))
  check('scheduled list', await call('GET', '/api/messages/scheduled'))
  const scheduled = check('scheduled create', await call('POST', '/api/messages/scheduled', {
    conversationId: conv.id,
    content: 'later',
    scheduledFor: new Date(Date.now() + 3600_000).toISOString(),
  }), 201)
  check('scheduled cancel', await call('DELETE', `/api/messages/scheduled/${scheduled.data.id}`))

  // groups
  const groups = check('groups list', await call('GET', '/api/groups'))
  if (groups.data.length) {
    const g = groups.data[0]
    check('group get', await call('GET', `/api/groups/${g.id}`))
    check('group patch', await call('PATCH', `/api/groups/${g.id}`, { description: 'Team room' }))
    check('group members', await call('GET', `/api/groups/${g.id}/members`))
    check('group permissions get', await call('GET', `/api/groups/${g.id}/permissions`))
    check('group permissions put', await call('PUT', `/api/groups/${g.id}/permissions`, { send_messages: 'everyone' }))
    check('group invite', await call('GET', `/api/groups/${g.id}/invitations`))
    check('group permissions put camelCase', await call('PUT', `/api/groups/${g.id}/permissions`, { sendMessages: 'everyone' }))
    const members = check('group members list', await call('GET', `/api/groups/${g.id}/members`))
    const removable = (members.data as { id: string; role: string }[]).find((m) => m.role === 'member')
    if (removable) {
      check('group member role', await call('PATCH', `/api/groups/${g.id}/members`, { userId: removable.id, role: 'admin' }))
      check('group member demote', await call('PATCH', `/api/groups/${g.id}/members`, { userId: removable.id, role: 'member' }))
    }
  }

  // group create + leave
  const target = users.data.find((u: any) => u.id !== me.id)
  const created = check('group create', await call('POST', '/api/groups', { name: `Smoke ${Date.now()}`, participantIds: [target.id] }), 201)
  check('group created get', await call('GET', `/api/groups/${created.data.groupId}`))
  check('owner cannot leave without transfer', await call('DELETE', `/api/groups/${created.data.groupId}`, { userId: me.id }), 403)
  check('group member leaves', await call('DELETE', `/api/groups/${created.data.groupId}/members`, { userId: target.id }))

  // verification + two-step
  check('verification request', await call('POST', '/api/auth/verify/request', { channel: 'email', target: 'amina@oryxchat.dev' }), [200, 202])
  check('password recovery request', await call('POST', '/api/auth/recover', { identifier: 'kwame@oryxchat.dev' }), [200, 202])
  check('two-step enable', await call('POST', '/api/auth/two-step/toggle', { enabled: true, pin: '123456' }))
  check('two-step disable', await call('POST', '/api/auth/two-step/toggle', { enabled: false, pin: '123456' }))
  check('two-step rejects bad pin', await call('POST', '/api/auth/two-step/toggle', { enabled: true, pin: '12' }), 400)

  // status
  const statusCreated = check('status create', await call('POST', '/api/status', { type: 'text', content: 'shipping', privacy: 'contacts' }), 201)
  const statusId = statusCreated?.data?.id
  check('status feed', await call('GET', '/api/status?scope=recent'))
  check('status mine', await call('GET', '/api/status?scope=mine'))
  if (statusId) {
    check('status get', await call('GET', `/api/status/${statusId}`))
    check('status viewers', await call('GET', `/api/status/${statusId}/viewers`))
    check('status react', await call('POST', `/api/status/${statusId}/reactions`, { emoji: '🔥' }))
    check('status replies', await call('GET', `/api/status/${statusId}/reactions`))
  }

  // channels
  const channels = check('channels discover', await call('GET', '/api/channels'))
  const channel = channels.data[0]
  if (channel) {
    check('channel get', await call('GET', `/api/channels/${channel.id}`))
    check('channel updates', await call('GET', `/api/channels/${channel.id}/updates`))
    check('channel follow', await call('POST', `/api/channels/${channel.id}/follow`))
    check('channel mute', await call('POST', `/api/channels/${channel.id}/follow`))
  }

  // communities
  const communities = check('communities mine', await call('GET', '/api/communities'))
  check('communities discover', await call('GET', '/api/communities?discover=true'))
  const community = communities.data[0]
  if (community) {
    const detail = check('community get', await call('GET', `/api/communities/${community.id}`))
    check('community members', await call('GET', `/api/communities/${community.id}/members`))
    check('community groups', await call('GET', `/api/communities/${community.id}/groups`))
    void detail
  }

  // calls
  const calls = check('call history', await call('GET', '/api/calls'))
  void calls
  check('call history missed', await call('GET', '/api/calls?filter=missed'))
  const links = check('call links list', await call('GET', '/api/calls/links'))
  void links
  check('call link create', await call('POST', '/api/calls/links', { title: 'Smoke', joinPolicy: 'open' }), 201)

  // notifications / search / settings
  check('notifications', await call('GET', '/api/notifications'))
  check('notifications read', await call('POST', '/api/notifications/read', {}))
  check('search all', await call('GET', '/api/search?q=hello'))
  check('search messages', await call('GET', '/api/search/messages?q=hello'))
  check('search contacts', await call('GET', '/api/search/contacts?q=a'))
  check('settings bundle', await call('GET', '/api/settings'))
  check('settings privacy get', await call('GET', '/api/settings/privacy'))
  check('settings privacy patch', await call('PATCH', '/api/settings/privacy', { readReceipts: true }))
  check('settings notifications', await call('GET', '/api/settings/notifications'))
  check('settings appearance', await call('GET', '/api/settings/appearance'))
  check('settings security', await call('GET', '/api/settings/security'))
  check('settings sessions', await call('GET', '/api/settings/sessions'))
  check('settings export', await call('GET', '/api/settings/export'))
  check('settings account summary', await call('GET', '/api/settings/account'))

  // devices
  const devices = check('devices', await call('GET', '/api/devices'))
  void devices
  const linkReq = check('device link request', await call('POST', '/api/auth/device-link', {}), 201)
  check('device link status', await call('GET', `/api/auth/device-link?code=${linkReq.data.code}`))
  check('device link approve', await call('PATCH', '/api/auth/device-link', { code: linkReq.data.code }))

  // business
  check('business profile get', await call('GET', '/api/business'))
  check('business profile put', await call('PUT', '/api/business', { name: 'Smoke Studio', category: 'Design' }))
  const category = check('business category create', await call('POST', '/api/business/categories', { name: 'Smoke' }), 201)
  check('business categories', await call('GET', '/api/business/categories'))
  const product = check('product create', await call('POST', '/api/business/products', {
    name: 'Smoke product',
    priceCents: 1500,
    currency: 'USD',
    categoryId: category.data.id,
  }), 201)
  check('product list', await call('GET', '/api/business/products'))
  check('product get', await call('GET', `/api/business/products/${product.data.id}`))
  check('product patch', await call('PATCH', `/api/business/products/${product.data.id}`, { priceCents: 1800 }))
  check('product delete', await call('DELETE', `/api/business/products/${product.data.id}`))
  check('category delete', await call('DELETE', `/api/business/categories?id=${category.data.id}`))

  // ai
  check('ai conversations', await call('GET', '/api/ai/conversations'))
  check('ai prompt', await call('POST', '/api/ai/chat', { message: 'hello there' }))
  check('features', await call('GET', '/api/features'))
  check('media library', await call('GET', '/api/media'))
  check('health', await call('GET', '/api/health'))

  console.log(failures ? `\n${failures} FAILURES` : '\nall smoke checks passed')
  process.exit(failures ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
