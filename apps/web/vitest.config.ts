import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // Test against the core's source, so a stale dist can't hide a difference.
    alias: { 'social-ingest': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)) },
  },
  test: { name: 'web', include: ['test/**/*.test.ts'] },
})
