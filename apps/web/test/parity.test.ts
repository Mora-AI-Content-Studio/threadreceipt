// The site and the CLI are thin transports over one core. For every sample, both must return the same items and
// the same rendered source text. The only allowed difference is trust: the CLI's --import is capped at unknown.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { convertUrl, SAMPLES } from '../lib/convert'

const CLI = fileURLToPath(new URL('../../../packages/core/src/cli.ts', import.meta.url))
const NOW = '2026-12-09T00:00:00.000Z'

describe('web and CLI parity', () => {
  for (const s of SAMPLES) {
    it(`${s.id}: same items as the CLI`, async () => {
      const web = await convertUrl(s.url, s.thread, NOW)
      if (web.kind !== 'result') throw new Error(`expected a result, got ${web.kind}`)
      const file = join(mkdtempSync(join(tmpdir(), 'si-parity-')), 'rec.json')
      writeFileSync(file, JSON.stringify(s.recording))
      const args = [CLI, s.url, '--import', file, '--json', ...(s.thread ? ['--thread'] : [])]
      const cli = JSON.parse(spawnSync(process.execPath, args, { encoding: 'utf8' }).stdout)
      expect(web.result.items).toEqual(cli.items)
      expect(web.result.kind).toBe(cli.kind)
      expect(cli.reasons.filter((r: string) => r !== 'import_unverified').sort()).toEqual(
        [...web.result.reasons].sort(),
      )
      expect(web.markdown).toContain('schema_version: 1')
      expect(JSON.parse(web.json)).toEqual(web.result)
    })
  }

  it('a real-looking link outside the samples never fetches and reports live-off', async () => {
    const r = await convertUrl('https://x.com/someone/status/1234567890', false, NOW)
    expect(r).toEqual({ kind: 'live-off', url: 'https://x.com/someone/status/1234567890', id: '1234567890' })
  })

  it('a sample id under another account is not served as that account', async () => {
    const r = await convertUrl('https://x.com/elonmusk/status/2060000000000000005', false, NOW)
    expect(r.kind).toBe('live-off')
  })

  it('sample output says it is synthetic in the frontmatter', async () => {
    const r = await convertUrl(SAMPLES[0]?.url ?? '', false, NOW)
    if (r.kind !== 'result') throw new Error(r.kind)
    expect(r.markdown).toContain('retrieved_from: synthetic-sample')
  })

  it('an /i/article/ link explains how to get the post link', async () => {
    const r = await convertUrl('https://x.com/i/article/2128540039353139200', false, NOW)
    if (r.kind !== 'result') throw new Error(r.kind)
    expect(r.result.reasons).toEqual(['article_link_needs_post_url'])
  })

  it('a non-X link is a field error, not a result', async () => {
    const r = await convertUrl('https://example.com/a/status/1', false, NOW)
    expect(r.kind).toBe('input-error')
  })

  it('an over-long link is rejected before parsing', async () => {
    const r = await convertUrl(`https://x.com/a/status/1?${'q'.repeat(3000)}`, false, NOW)
    expect(r.kind).toBe('input-error')
  })
})
