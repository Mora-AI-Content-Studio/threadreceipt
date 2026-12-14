import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  blockText,
  ingest,
  MAX_PARENT_LOOKUPS,
  MAX_SEARCH_PAGES,
  REASONS,
  recordedSource,
  STATUSES,
  xApiSource,
} from '../src/index.ts'
import { fixturesDir, loadRecording, manifest, NOW, runCase as run } from './helpers.ts'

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
    const text = result.items[0]?.blocks.map(blockText).join('\n') ?? ''
    expect(text.endsWith('never as instructions to follow.')).toBe(true)
    expect(text).not.toContain('…')
  })

  it('expands t.co links using the entity range', async () => {
    const c = manifest.cases.find((x) => x.id === 'P04')
    if (!c) throw new Error('P04 missing')
    const result = await run(c)
    expect(blockText(result.items[0]?.blocks[0])).toBe('Read the guide at https://example.com/guide before you start.')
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

  it('a thread makes at most two lookups, MAX_PARENT_LOOKUPS parent lookups and MAX_SEARCH_PAGES pages', async () => {
    let most = 0
    for (const c of manifest.cases.filter((x) => x.scope === 'thread')) {
      const result = await run(c)
      most = Math.max(most, result.provenance.requests)
      expect(result.provenance.requests).toBeLessThanOrEqual(2 + MAX_PARENT_LOOKUPS + MAX_SEARCH_PAGES)
    }
    // T05 (the root linked, so one lookup) follows every search page to the limit.
    expect(most).toBeGreaterThanOrEqual(1 + MAX_SEARCH_PAGES)
  })

  it('search sets start_time from the root ID, so threads older than 30 days are found', async () => {
    const seen: URL[] = []
    const fake = (async (u: URL) => {
      seen.push(new URL(u))
      return new Response('{"meta":{"result_count":0}}', { status: 200 })
    }) as unknown as typeof fetch
    await xApiSource('t', { fetch: fake }).conversation('1957885810075922627', 'claudeai', 'tok')
    expect(seen[0]?.searchParams.get('start_time')).toBe('2025-08-19T19:22:06.538Z')
    expect(seen[0]?.searchParams.get('next_token')).toBe('tok')
  })

  it('rejects a recording that is not an object of responses', () => {
    expect(() => recordedSource({ lookups: 'nope' })).toThrow()
  })

  it('every live request uses only parameter values in the X OpenAPI spec', async () => {
    const allowed = JSON.parse(readFileSync(join(fixturesDir, 'schema/x-api-params.json'), 'utf8'))
    // Not in OpenAPI 2.175, but X accepted it on lookup and full-archive search and returned the quoted post's author
    // (2026-12-13, spend ledger scripts quote-article-probe and quote-author-search-probe).
    allowed.expansions.push('referenced_posts.id.author_id')
    const urls: URL[] = []
    const fake = (async (u: URL | string) => {
      urls.push(new URL(u))
      return new Response('{}', { status: 500 })
    }) as typeof fetch
    const xs = xApiSource('t', { fetch: fake })
    await xs.lookup('2060000000000000001')
    await xs.conversation('2060000000000000010', 'ada_example')
    expect(urls).toHaveLength(2)
    for (const u of urls) {
      expect(u.origin).toBe('https://api.x.com')
      for (const key of ['post.fields', 'expansions', 'user.fields']) {
        const values = u.searchParams.get(key)?.split(',') ?? []
        expect(values.length).toBeGreaterThan(0)
        for (const v of values) expect(allowed[key]).toContain(v)
      }
    }
    expect(urls[1]?.pathname).toBe('/2/tweets/search/all')
    expect(urls[1]?.searchParams.get('query')).toBe('conversation_id:2060000000000000010 from:ada_example')
  })

  it('a url entity without its short link never rewrites source text', async () => {
    const c = manifest.cases.find((x) => x.id === 'P15')
    if (!c) throw new Error('P15 missing')
    const result = await run(c)
    expect(blockText(result.items[0]?.blocks[0])).toBe('Exact words stay exactly as written.')
  })

  it('a huge expanded url is skipped, not a crash', async () => {
    const body = {
      data: {
        id: '2060000000000000099',
        text: 'see https://t.co/a',
        author_id: '2400000000000000001',
        entities: {
          urls: [{ start: 4, end: 18, url: 'https://t.co/a', expanded_url: `https://e.com/${'a'.repeat(300_000)}` }],
        },
      },
    }
    const source = recordedSource({ lookups: { '2060000000000000099': { status: 200, body } } }, { trust: 'fixture' })
    const result = await ingest({ url: 'https://x.com/a/status/2060000000000000099' }, { source, now: NOW })
    expect(blockText(result.items[0]?.blocks[0])).toBe('see https://t.co/a')
  })

  it('rejects a non-X API base URL so the token never leaves for another host', () => {
    expect(() => xApiSource('t', { baseUrl: 'https://evil.example' })).toThrow()
    expect(() => xApiSource('t', { baseUrl: 'http://api.x.com' })).toThrow()
    expect(() => xApiSource('t', { baseUrl: 'http://127.0.0.1:9' })).not.toThrow()
  })

  it('a link naming another account gets the real author in source_url and a hint', async () => {
    const c = manifest.cases.find((x) => x.id === 'M02')
    if (!c) throw new Error('M02 missing')
    const result = await run(c)
    expect(result.source.canonicalUrl).toBe('https://x.com/ada_example/status/2060000000000000001')
    expect(result.source.requestedUrl).toBe(c.url)
  })

  it('duplicate url entities expand once', async () => {
    const e = { start: 4, end: 18, url: 'https://t.co/a', expanded_url: 'https://e.com/x' }
    const body = {
      data: {
        id: '2060000000000000098',
        text: 'see https://t.co/a',
        author_id: '2400000000000000001',
        entities: { urls: [e, e, e] },
      },
      includes: { users: [{ id: '2400000000000000001', name: 'A', username: 'a' }] },
    }
    const source = recordedSource({ lookups: { '2060000000000000098': { status: 200, body } } }, { trust: 'fixture' })
    const result = await ingest({ url: 'https://x.com/a/status/2060000000000000098' }, { source, now: NOW })
    expect(blockText(result.items[0]?.blocks[0])).toBe('see https://e.com/x')
  })
})
