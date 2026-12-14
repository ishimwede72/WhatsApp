type Json = Record<string, unknown>

export async function apiPost(url: string, body: unknown, cookie?: string) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as Json
  const setCookie = res.headers.get('set-cookie') ?? ''
  const cookieHeader = setCookie
    .split(/,(?=[^;]+?=)/)
    .map((c) => c.split(';')[0])
    .join('; ')
  return { status: res.status, json, cookie: cookieHeader }
}

export async function apiGet(url: string, cookie?: string) {
  const res = await fetch(url, { headers: cookie ? { cookie } : {} })
  const json = (await res.json().catch(() => ({}))) as Json
  return { status: res.status, json }
}

/** Clears the in-process rate limiter between test cases (dev/test servers only). */
export async function resetRateLimits(base: string) {
  await fetch(`${base}/api/auth/dev/reset-rate-limits`, { method: 'POST' }).catch(() => undefined)
}
