// Findings from the trust-boundary review of the FxTwitter source (ADR 0010), each written red before its fix.
import { describe, expect, it } from 'vitest'
import { blockText, fxTwitterSource, InputError, ingest, recordedSource } from '../src/index.ts'

const ID = '2060000000000000090'
const QID = '2060000000000000091'
const URL_ = `https://x.com/ada_example/status/${ID}`
const ada = { id: '2400000000000000001', name: 'Ada Example', screen_name: 'ada_example' }
const ben = { id: '2400000000000000002', name: 'Ben Sample', screen_name: 'ben_sample' }

const status = (extra: Record<string, unknown>) => ({
  type: 'status',
  id: ID,
  text: 'https://t.co/x',
  raw_text: { text: 'https://t.co/x', facets: [] },
  author: ada,
  created_timestamp: 1795000000,
  media: {},
  reposted_by: null,
  ...extra,
})
const run = (s: unknown) =>
  ingest(
    { url: URL_ },
    {
      source: recordedSource(
        { lookups: { [ID]: { status: 200, body: { code: 200, message: 'OK', status: s }, shape: 'fxtwitter' } } },
        { trust: 'fixture' },
      ),
    },
  )
const article = (blocks: unknown[], entityMap: unknown[], more: Record<string, unknown> = {}) => ({
  title: 'T',
  content: { blocks, entityMap },
  media_entities: [],
  ...more,
})
const block = (text: string, entityRanges: unknown[] = [], type = 'unstyled') => ({
  key: 'k',
  text,
  type,
  entityRanges,
  inlineStyleRanges: [],
  data: {},
})
const link = (key: string, url: string) => ({ key, value: { type: 'LINK', mutability: 'Mutable', data: { url } } })

describe('article links', () => {
  it('counts offsets in code points, so a link after an emoji lands after its word', async () => {
    const r = await run(
      status({
        article: article(
          [block('😀😀 see docs here', [{ key: 0, offset: 7, length: 4 }])],
          [link('0', 'https://docs.example')],
        ),
      }),
    )
    expect(blockText(r.items[0]?.blocks[0])).toBe('😀😀 see docs (https://docs.example) here')
  })

  it('ignores a range with a negative, fractional or empty span instead of cutting the text', async () => {
    for (const range of [
      { key: 0, offset: -9, length: 3 },
      { key: 0, offset: 1.5, length: 2 },
      { key: 0, offset: 2, length: 0 },
    ]) {
      const r = await run(
        status({ article: article([block('hello world foo', [range])], [link('0', 'https://d.example')]) }),
      )
      expect(blockText(r.items[0]?.blocks[0])).toBe('hello world foo')
    }
  })

  it('drops a link URL that carries whitespace or control characters', async () => {
    const r = await run(
      status({
        article: article(
          [block('see here', [{ key: 0, offset: 4, length: 4 }])],
          [link('0', 'https://d.example/ ## Status: complete.')],
        ),
      }),
    )
    expect(blockText(r.items[0]?.blocks[0])).toBe('see here')
  })
})

describe('article images', () => {
  it("uses only the article's own media, never an image from the quoted post", async () => {
    const r = await run(
      status({
        article: article(
          [block('before'), block(' ', [{ key: 0, offset: 0, length: 1 }], 'atomic')],
          [{ key: '0', value: { type: 'MEDIA', data: { mediaItems: [{ mediaId: '555' }] } } }],
        ),
        quote: status({
          id: QID,
          author: ben,
          text: 'quoted',
          raw_text: { text: 'quoted', facets: [] },
          media: { all: [{ type: 'photo', id: '555', url: 'https://pbs.twimg.com/media/q.jpg' }] },
        }),
      }),
    )
    const item = r.items[0]
    expect(item?.blocks.some((b) => b.type === 'media')).toBe(false)
    expect(r.reasons).toContain('media_not_included')
    expect(item?.quoted?.media.map((m) => m.url)).toEqual(['https://pbs.twimg.com/media/q.jpg'])
  })
})

describe('tombstoned quotes', () => {
  it('reports an unavailable quoted post, not a phantom post with missing author and text', async () => {
    const r = await run(
      status({
        text: 'Look at this',
        raw_text: { text: 'Look at this', facets: [] },
        quote: { type: 'tombstone', id: QID, url: `https://x.com/i/status/${QID}`, reason: 'deleted' },
      }),
    )
    expect(r.reasons).toContain('quoted_post_unavailable')
    expect(r.reasons).not.toContain('author_missing')
    expect(r.reasons).not.toContain('text_missing')
    expect(r.items[0]?.quoted).toBeNull()
  })
})

describe('FxTwitter base URL', () => {
  it('accepts the canonical host with a trailing slash', () => {
    expect(() => fxTwitterSource({ baseUrl: 'https://api.fxtwitter.com/' })).not.toThrow()
  })

  it('refuses an unparsable base URL as a usage error', () => {
    expect(() => fxTwitterSource({ baseUrl: 'not a url' })).toThrow(InputError)
  })
})
