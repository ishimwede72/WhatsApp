import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Toaster } from '@/components/ui/primitives'
import { ThemeBoot } from '@/components/layout/theme-boot'

export const metadata: Metadata = {
  title: { default: 'Messenger — chat, calls, communities', template: '%s · Messenger' },
  description:
    'A full-stack messaging workspace: real-time chats, groups, channels, communities, status updates, calls and media sharing.',
  applicationName: 'Messenger',
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3f5f4' },
    { media: '(prefers-color-scheme: dark)', color: '#0c1110' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-[var(--surface)] focus:px-3 focus:py-2 focus:shadow-e3"
        >
          Skip to main content
        </a>
        {children}
        <Toaster />
        <ThemeBoot />
      </body>
    </html>
  )
}
