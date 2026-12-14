/** Opaque cursor of (timestamp, id) for stable keyset pagination. */
export type Cursor = { at: string; id: string }

export function encodeCursor(at: string | Date, id: string): string {
  const iso = typeof at === 'string' ? new Date(at).toISOString() : at.toISOString()
  return Buffer.from(`${iso}|${id}`).toString('base64url')
}

export function decodeCursor(raw: string | null | undefined): Cursor | null {
  if (!raw) return null
  try {
    const decoded = Buffer.from(raw, 'base64url').toString('utf8')
    const [at, id] = decoded.split('|')
    if (!at || !id || Number.isNaN(new Date(at).getTime())) return null
    return { at, id }
  } catch {
    return null
  }
}
