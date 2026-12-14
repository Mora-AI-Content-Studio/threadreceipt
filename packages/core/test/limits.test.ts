// The request limits are what ingest actually spends: no fixture goes past them, and the search limit is reachable.
import { describe, expect, it } from 'vitest'
import {
  ingest,
  MAX_SEARCH_PAGES,
  MAX_THREAD_REQUESTS,
  reasonText,
  recordedSource,
  type XSource,
} from '../src/index.ts'
import { inWords } from '../src/limits.ts'
import { loadRecording, manifest, NOW, runCase } from './helpers.ts'

describe('request limits', () => {
  it('no fixture makes more requests than its scope allows', async () => {
    for (const c of manifest.cases) {
      if (!c.recording) continue
      const r = await runCase(c)
      const cap = (c.scope ?? 'post') === 'thread' ? MAX_THREAD_REQUESTS : 1
      expect(r.provenance.requests, c.id).toBeLessThanOrEqual(cap)
    }
  })

  it('a thread longer than the limit stops at MAX_SEARCH_PAGES search pages', async () => {
    const c = manifest.cases.find((x) => x.id === 'T05')
    if (!c) throw new Error('T05 missing from the manifest')
    const inner = recordedSource(loadRecording(c), { trust: 'fixture' })
    let pages = 0
    const source: XSource = {
      ...inner,
      conversation: (r, h, t) => {
        pages++
        return inner.conversation(r, h, t)
      },
    }
    const r = await ingest({ url: c.url }, { source, scope: 'thread', now: NOW })
    expect(pages).toBe(MAX_SEARCH_PAGES)
    expect(r.reasons).toContain('thread_truncated_by_limit')
  })

  it('the truncation reason names the current limit', () => {
    expect(reasonText('thread_truncated_by_limit')).toContain(`(${inWords(MAX_SEARCH_PAGES)} pages)`)
  })
})
