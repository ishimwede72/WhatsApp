'use client'
import { useEffect } from 'react'
import { disconnectSocket } from '@/lib/socket-client'
import { hydratePreferences, useSession } from '@/stores/session'

/** Applies stored theme/density before paint-ish and keeps system theme in sync. */
export function ThemeBoot() {
  useEffect(() => {
    hydratePreferences()
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const listener = () => {
      if (useSession.getState().theme === 'system') {
        document.documentElement.classList.toggle('dark', media.matches)
        document.documentElement.classList.toggle('light', !media.matches)
      }
    }
    media.addEventListener('change', listener)
    const onUnload = () => disconnectSocket()
    window.addEventListener('pagehide', onUnload)
    return () => {
      media.removeEventListener('change', listener)
      window.removeEventListener('pagehide', onUnload)
    }
  }, [])
  return null
}
