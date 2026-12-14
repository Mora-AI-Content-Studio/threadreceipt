import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '../../../fixtures')

export type ManifestCase = {
  id: string
  split: 'dev' | 'heldout'
  covers: string
  url: string
  scope?: 'post' | 'thread'
  trust?: 'fixture' | 'import'
  recording: string | null
  fallback?: string | null
  text?: string
  shapeVerified: boolean
  expect: { status: string; reasons: string[]; items?: string[]; hints?: string[] }
}

export const manifest = JSON.parse(readFileSync(join(fixturesDir, 'manifest.json'), 'utf8')) as {
  cases: ManifestCase[]
}

export function loadRecording(c: ManifestCase): unknown {
  if (!c.recording) return undefined
  return JSON.parse(readFileSync(join(fixturesDir, c.recording), 'utf8'))
}

export const NOW = '2026-12-09T00:00:00.000Z'

/** Run one manifest case through the core exactly as a caller would. */
export async function runCase(c: ManifestCase) {
  const { ingest, recordedSource } = await import('../src/index.ts')
  const source = c.recording ? recordedSource(loadRecording(c), { trust: c.trust ?? 'fixture' }) : undefined
  const input = c.text !== undefined ? { text: c.text, url: c.url } : { url: c.url }
  const fallback = c.fallback
    ? recordedSource(JSON.parse(readFileSync(join(fixturesDir, c.fallback), 'utf8')), {
        trust: 'fixture',
        label: 'x-api',
      })
    : undefined
  return ingest(input, { source, scope: c.scope ?? 'post', now: NOW, ...(fallback ? { fallback } : {}) })
}
