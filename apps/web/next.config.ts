import type { NextConfig } from 'next'

const config: NextConfig = {
  // Synthetic recordings are read from the repo's fixtures folder at build time.
  outputFileTracingIncludes: { '/': ['../../fixtures/recordings/**', '../../fixtures/manifest.json'] },
  poweredByHeader: false,
}

export default config
