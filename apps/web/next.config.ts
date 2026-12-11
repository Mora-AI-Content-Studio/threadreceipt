import type { NextConfig } from 'next'

const config: NextConfig = {
  // Synthetic recordings are read from the repo's fixtures folder at build time.
  outputFileTracingIncludes: { '/': ['../../fixtures/recordings/**', '../../fixtures/manifest.json'] },
  poweredByHeader: false,
  // AVIF first (about a fifth smaller than WebP for the prints), WebP for browsers without it. Quality stays at the
  // default 75 so the woodcut grain holds; Next 16 needs the allowed qualities listed.
  images: { formats: ['image/avif', 'image/webp'], qualities: [75] },
}

export default config
