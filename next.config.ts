import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '26mb' } },
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: false },
  async headers() {
    /**
     * Framing is denied by default (clickjacking protection). Set `EMBED_ANCESTORS` to a
     * space-separated list of origins to allow embedding — needed when the app is shown inside
     * a preview or admin shell hosted on another origin. When set, `frame-ancestors` replaces
     * `X-Frame-Options` because browsers ignore the latter when a CSP is present.
     */
    const embedAncestors = (process.env.EMBED_ANCESTORS ?? process.env.NEXT_PUBLIC_EMBED_ANCESTORS ?? '')
      .split(/\s+/)
      .filter(Boolean)
    const framing = embedAncestors.length
      ? [{ key: 'Content-Security-Policy', value: `frame-ancestors 'self' ${embedAncestors.join(' ')}` }]
      : [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }]
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          ...framing,
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=(self)' },
        ],
      },
    ]
  },
}
export default nextConfig
