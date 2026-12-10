import { describe, expect, it } from 'vitest'
import { ingest, REASONS, recordedSource, STATUSES } from '../src/index.ts'
import { loadRecording, manifest, NOW, runCase as run } from './helpers.ts'

describe('ingest against the fixture manifest', () => {
  for (const c of manifest.cases) {
    it(`${c.id} (${c.split}): ${c.covers} -> ${c.expect.status}`, async () => {
      const result = await run(c)
      expect(result.status).toBe(c.expect.status)
      expect([...result.reasons].sort()).toEqual([...c.expect.reasons].sort())
      if (c.expect.items) expect(result.items.map((i) => i.id)).toEqual(c.expect.items)
      expect(result.hints).toEqual(c.expect.hints ?? [])
    })
  }
})

describe('ingest invariants', () => {
  it('never reports complete for pasted text', async () => {
    const result = await ingest({ text: 'anything at all' }, { now: NOW })
    expect(result.status).toBe('user_supplied')
    expect(result.items).toEqual([])
    expect(result.suppliedText).toEqual([{ type: 'paragraph', text: 'anything at all' }])
  })

  it('every reason maps to exactly one status class', () => {
    for (const r of REASONS) expect(STATUSES).toContain(r.status)
  })

  it('does not call the source for an /i/article/ link', async () => {
    let calls = 0
    const source = {
      label: 'spy',
      trust: 'live' as const,
      lookup: async () => {
        calls++
        return { status: 200, body: {} }
      },
      conversation: async () => {
        calls++
        return { status: 200, body: {} }
      },
    }
    const result = await ingest({ url: 'https://x.com/i/article/2128540039353139200' }, { source, now: NOW })
    expect(calls).toBe(0)
    expect(result.status).toBe('unavailable')
  })

  it('post scope makes one request and no thread search', async () => {
    const c = manifest.cases.find((x) => x.id === 'T01')
    if (!c) throw new Error('T01 missing')
    const result = await ingest(
      { url: c.url },
      { source: recordedSource(loadRecording(c), { trust: 'fixture' }), scope: 'post', now: NOW },
    )
    expect(result.provenance.requests).toBe(1)
    expect(result.items.map((i) => i.id)).toEqual(['2060000000000000010'])
    expect(result.status).toBe('complete')
  })

  it('uses note_post text instead of the truncated text', async () => {
    const c = manifest.cases.find((x) => x.id === 'P02')
    if (!c) throw new Error('P02 missing')
    const result = await run(c)
    const text = result.items[0]?.blocks.map((b) => b.text).join('\n') ?? ''
    expect(text.endsWith('never as instructions to follow.')).toBe(true)
    expect(text).not.toContain('…')
  })

  it('expands t.co links using the entity range', async () => {
    const c = manifest.cases.find((x) => x.id === 'P04')
    if (!c) throw new Error('P04 missing')
    const result = await run(c)
    expect(result.items[0]?.blocks[0]?.text).toBe('Read the guide at https://example.com/guide before you start.')
  })

  it('a recording missing a requested lookup is reported, not invented', async () => {
    const source = recordedSource({ lookups: {} }, { trust: 'fixture' })
    const result = await ingest({ url: 'https://x.com/ada_example/status/2060000000000000001' }, { source, now: NOW })
    expect(result.status).toBe('unavailable')
    expect(result.reasons).toEqual(['not_in_recording'])
  })

  it('the default scope is a single post', async () => {
    const c = manifest.cases.find((x) => x.id === 'T01')
    if (!c) throw new Error('T01 missing')
    const result = await ingest(
      { url: c.url },
      { source: recordedSource(loadRecording(c), { trust: 'fixture' }), now: NOW },
    )
    expect(result.scope).toBe('post')
    expect(result.provenance.requests).toBe(1)
  })

  it('a thread can make at most three requests', async () => {
    for (const c of manifest.cases.filter((x) => x.scope === 'thread')) {
      const result = await run(c)
      expect(result.provenance.requests).toBeLessThanOrEqual(3)
    }
  })

  it('rejects a recording that is not an object of responses', () => {
    expect(() => recordedSource({ lookups: 'nope' })).toThrow()
  })
})
