export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export function addMs(date: Date, ms: number) {
  return new Date(date.getTime() + ms)
}

export function fromNow(ms: number) {
  return new Date(Date.now() + ms)
}

export function iso(d: Date | string | null | undefined) {
  if (!d) return null
  return (typeof d === 'string' ? new Date(d) : d).toISOString()
}

export function relativeTime(input: Date | string, now = new Date()) {
  const date = typeof input === 'string' ? new Date(input) : input
  const diff = now.getTime() - date.getTime()
  const abs = Math.abs(diff)
  if (abs < MINUTE) return 'now'
  if (abs < HOUR) return `${Math.floor(abs / MINUTE)}m`
  if (abs < DAY) return `${Math.floor(abs / HOUR)}h`
  if (abs < 7 * DAY) return `${Math.floor(abs / DAY)}d`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function dayLabel(input: Date | string, now = new Date()) {
  const date = typeof input === 'string' ? new Date(input) : input
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((startOf(now) - startOf(date)) / DAY)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return date.toLocaleDateString(undefined, { weekday: 'long' })
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

export function clockTime(input: Date | string) {
  const date = typeof input === 'string' ? new Date(input) : input
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function formatDuration(seconds: number) {
  const s = Math.max(0, Math.round(seconds))
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export function formatDateTime(input: Date | string) {
  const date = typeof input === 'string' ? new Date(input) : input
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function formatCallDuration(seconds: number | null | undefined) {
  if (!seconds || seconds < 1) return '—'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.round(seconds % 60)
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m ${s}s`
  return `${s}s`
}
