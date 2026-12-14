'use client'
import { create } from 'zustand'

export type SessionUser = {
  id: string
  name: string
  email: string | null
  phone: string | null
  about: string | null
  avatarUrl: string | null
  emailVerified: boolean
  phoneVerified: boolean
  presence: 'online' | 'away' | 'offline'
  lastSeenAt: string | null
  onboardedAt: string | null
}

type SessionState = {
  user: SessionUser | null
  setUser: (user: SessionUser | null) => void
  patchUser: (patch: Partial<SessionUser>) => void
  theme: 'light' | 'dark' | 'system'
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  density: 'comfortable' | 'compact'
  setDensity: (d: 'comfortable' | 'compact') => void
  fontScale: number
  setFontScale: (n: number) => void
  reducedMotion: boolean
  setReducedMotion: (v: boolean) => void
  connected: boolean
  setConnected: (v: boolean) => void
}

function applyTheme(theme: 'light' | 'dark' | 'system') {
  if (typeof document === 'undefined') return
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme
  document.documentElement.classList.toggle('dark', resolved === 'dark')
  document.documentElement.classList.toggle('light', resolved === 'light')
  try {
    localStorage.setItem('oryx-theme', theme)
  } catch {
    /* ignore quota errors */
  }
}

export const useSession = create<SessionState>((set, get) => ({
  user: null,
  setUser: (user) => set({ user }),
  patchUser: (patch) =>
    set(() => {
      const current = get().user
      return current ? { user: { ...current, ...patch } } : {}
    }),
  theme: 'system',
  setTheme: (theme) => {
    applyTheme(theme)
    set({ theme })
  },
  density: 'comfortable',
  setDensity: (density) => {
    if (typeof document !== 'undefined') document.documentElement.dataset.density = density
    set({ density })
  },
  fontScale: 1,
  setFontScale: (fontScale) => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.fontScale = fontScale < 1 ? 'sm' : fontScale > 1 ? 'lg' : 'md'
    }
    set({ fontScale })
  },
  reducedMotion: false,
  setReducedMotion: (reducedMotion) => {
    if (typeof document !== 'undefined') document.documentElement.dataset.reducedMotion = String(reducedMotion)
    set({ reducedMotion })
  },
  connected: false,
  setConnected: (connected) => set({ connected }),
}))

export function hydratePreferences() {
  if (typeof window === 'undefined') return
  try {
    const theme = (localStorage.getItem('oryx-theme') as 'light' | 'dark' | 'system' | null) ?? 'system'
    applyTheme(theme)
    useSession.setState({ theme })
    const density = localStorage.getItem('oryx-density') as 'comfortable' | 'compact' | null
    if (density) useSession.getState().setDensity(density)
    const fontScale = Number(localStorage.getItem('oryx-font-scale') ?? 1)
    if (Number.isFinite(fontScale)) useSession.getState().setFontScale(fontScale)
    if (localStorage.getItem('oryx-reduced-motion') === 'true') useSession.getState().setReducedMotion(true)
  } catch {
    /* ignore */
  }
}
