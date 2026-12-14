import type { NextConfig } from 'next'
import { REDIRECT_HOSTS, SITE_URL } from './lib/site'

const config: NextConfig = {
  // Synthetic recordings are read from the repo's fixtures folder at build time.
  outputFileTracingIncludes: { '/': ['../../fixtures/recordings/**', '../../fixtures/manifest.json'] },
  poweredByHeader: false,
  // AVIF first (about a fifth smaller than WebP for the prints), WebP for browsers without it. Quality stays at the
  // default 75 so the woodcut grain holds; Next 16 needs the allowed qualities listed.
  images: { formats: ['image/avif', 'image/webp'], qualities: [75] },
  async redirects() {
    // Old and alternate hosts (SITE_REDIRECT_HOSTS) go to SITE_URL for good. /api/mcp keeps answering on every host,
    // so MCP clients configured with the old address keep working without following a redirect on POST.
    return REDIRECT_HOSTS.map((host) => ({
      source: '/:path((?!api/mcp).*)',
      has: [{ type: 'host' as const, value: host }],
      destination: `${SITE_URL}/:path`,
      permanent: true,
    }))
  },
  async rewrites() {
    return {
      // Before the page is matched: an agent asking for Markdown at / gets the Markdown version of the page.
      beforeFiles: [
        {
          source: '/',
          destination: '/index.md',
          has: [{ type: 'header', key: 'accept', value: '(.*)text/markdown(.*)' }],
        },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
}

export default config
