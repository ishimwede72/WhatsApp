'use client'

import { useEffect, useState } from 'react'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { cn } from '@/lib/utils/cn'

const THEMES = [
  { value: 'default', label: 'Default', bubble: 'var(--bubble-out)' },
  { value: 'mint', label: 'Mint', bubble: '#CDEFD8' },
  { value: 'sand', label: 'Sand', bubble: '#F1E3C8' },
  { value: 'lavender', label: 'Lavender', bubble: '#E2DCF7' },
  { value: 'slate', label: 'Slate', bubble: '#D6E2EA' },
]

const WALLPAPERS = [
  { value: 'default', label: 'Plain' },
  { value: 'dots', label: 'Dots' },
  { value: 'waves', label: 'Waves' },
]

export function ChatThemePicker({ conversationId }: { conversationId: string }) {
  const [theme, setTheme] = useState('default')
  const [wallpaper, setWallpaper] = useState('default')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    api
      .get<{ theme: string; wallpaper: string }>(`/api/conversations/${conversationId}/theme`)
      .then((res) => {
        setTheme(res.data.theme)
        setWallpaper(res.data.wallpaper)
      })
      .catch(() => undefined)
  }, [conversationId])

  async function save() {
    setPending(true)
    try {
      await api.patch(`/api/conversations/${conversationId}/theme`, { theme, wallpaper })
      toast('Theme applied to this chat', 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[13px] font-medium">Bubble colour</p>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((item) => (
            <button
              key={item.value}
              onClick={() => setTheme(item.value)}
              aria-pressed={theme === item.value}
              className={cn(
                'flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-medium',
                theme === item.value ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-[var(--border)]',
              )}
            >
              <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: item.bubble }} aria-hidden />
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-[13px] font-medium">Wallpaper</p>
        <div className="flex flex-wrap gap-2">
          {WALLPAPERS.map((item) => (
            <button
              key={item.value}
              onClick={() => setWallpaper(item.value)}
              aria-pressed={wallpaper === item.value}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[12.5px] font-medium',
                wallpaper === item.value ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-[var(--border)]',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] p-4 chat-canvas">
        <div className="ml-auto w-fit max-w-[75%] rounded-[var(--radius-md)] bg-[var(--bubble-out)] px-3 py-2 text-[13px]">
          Preview bubble in this theme
        </div>
      </div>
      <Button onClick={save} loading={pending}>Apply</Button>
    </div>
  )
}
