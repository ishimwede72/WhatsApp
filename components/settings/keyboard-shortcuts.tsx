'use client'

import { useEffect } from 'react'

/** Registers the documented global shortcuts. Kept tiny so it cannot fight with the composer. */
export function KeyboardShortcuts() {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (event.key === '/' && !typing) {
        const search = document.querySelector<HTMLInputElement>('[data-chat-search]')
        if (search) {
          event.preventDefault()
          search.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return null
}
