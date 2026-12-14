// Findings from the live audit review (2026-12-10), each pinned with the real response shape.
import { describe, expect, it } from 'vitest'
import { blockText, ingest, recordedSource, render } from '../src/index.ts'

const ADA = { id: '2400000000000000001', name: 'Ada Example', username: 'ada_example' }
const BEN = { id: '2400000000000000002', name: 'Ben Sample', username: 'ben_sample' }
const NOW = '2026-12-10T00:00:00.000Z'
const run = async (post: Record<string, unknown>) =>
  ingest(
    { url: `https://x.com/ada_example/status/${post.id}` },
    {
      source: recordedSource(
        { lookups: { [String(post.id)]: { status: 200, body: { data: post, includes: { users: [ADA, BEN] } } } } },
        { trust: 'fixture' },
      ),
      now: NOW,
    },
  )
const base = { author_id: ADA.id, created_at: '2026-11-20T10:00:00.000Z', edit_history_post_ids: ['x'] }

describe('live audit findings', () => {
  it("an article's code blocks and tables are kept verbatim, after the text, and its media is reported", async () => {
    // Real shape (live 2026-12-10): content is the author's Markdown, already fenced or a table; "none" as language.
    const fenced = '```bash\n/goal ship it\n```'
    const table = '| **Loop** | Pro |\n|---|---|\n| yes | no |'
    const r = await run({
      ...base,
      id: '2060000000000000080',
      conversation_id: '2060000000000000080',
      text: 'https://t.co/a',
      article_title: { title: 'Prompts' },
      article: {
        title: 'Prompts',
        preview_text: 'Copy these.',
        plain_text: 'Here is the prompt you can copy:\n\nThen run it.',
        cover_media: '3_1',
        media_entities: ['3_2'],
        entities: {
          code: [
            { code: '/goal ship it', content: fenced, language: 'bash' },
            { code: '', content: table, language: 'none' },
            { code: '', content: '  ', language: 'none' },
          ],
        },
      },
    })
    expect(r.reasons).toEqual(
      expect.arrayContaining(['article_structure_unavailable', 'article_text_unverified', 'media_not_included']),
    )
    expect(r.status).toBe('partial')
    const blocks = r.items[0]?.blocks ?? []
    expect(blocks.slice(-2)).toEqual([
      { type: 'markdown', text: fenced },
      { type: 'markdown', text: table },
    ])
    const md = render(r, 'markdown')
    // Verbatim inside the quote: no second fence, no "none" label.
    expect(md).toContain('> ```bash\n> /goal ship it\n> ```')
    expect(md).toContain('> | **Loop** | Pro |')
    expect(md).not.toContain('````')
    expect(md).not.toContain('none')
  })

  it('a bare word with a path, auto-linked by X, shows as typed', async () => {
    const r = await run({
      ...base,
      id: '2060000000000000084',
      conversation_id: '2060000000000000084',
      text: 'Code: https://t.co/d',
      entities: {
        urls: [
          {
            start: 6,
            end: 20,
            url: 'https://t.co/d',
            expanded_url: 'http://github.com/foo',
            display_url: 'github.com/foo',
          },
        ],
      },
    })
    expect(blockText(r.items[0]?.blocks[0])).toBe('Code: github.com/foo')
  })

  it('zero-width characters that can hide text are shown; the emoji joiner stays', async () => {
    const r = await run({
      ...base,
      id: '2060000000000000085',
      conversation_id: '2060000000000000085',
      text: 'a\u200bb\u2060c\ufeffd 👩\u200d💻',
    })
    const md = render(r, 'markdown')
    expect(md).toContain('> a[U+200B]b[U+2060]c[U+FEFF]d 👩\u200d💻')
  })

  it('an ordinary link still expands to its full URL', async () => {
    const r = await run({
      ...base,
      id: '2060000000000000081',
      conversation_id: '2060000000000000081',
      text: 'Read https://t.co/b',
      entities: {
        urls: [
          {
            start: 5,
            end: 19,
            url: 'https://t.co/b',
            expanded_url: 'https://example.com/docs',
            display_url: 'example.com/docs',
          },
        ],
      },
    })
    expect(blockText(r.items[0]?.blocks[0])).toBe('Read https://example.com/docs')
  })

  it('a t.co link X made from a bare word shows the word', async () => {
    const r = await run({
      ...base,
      id: '2060000000000000082',
      conversation_id: '2060000000000000082',
      text: 'See https://t.co/c',
      entities: {
        urls: [
          { start: 4, end: 18, url: 'https://t.co/c', expanded_url: 'http://CLAUDE.md', display_url: 'CLAUDE.md' },
        ],
      },
    })
    expect(blockText(r.items[0]?.blocks[0])).toBe('See CLAUDE.md')
  })

  it("a reply to another account is not called part of the author's thread", async () => {
    const r = await run({
      ...base,
      id: '2060000000000000083',
      conversation_id: '2060000000000000099',
      in_reply_to_user_id: BEN.id,
      referenced_posts: [{ type: 'replied_to', id: '2060000000000000099' }],
      text: '@ben_sample Thanks.',
    })
    expect(r.hints).not.toContain('in_thread')
  })
})

// Findings from the founder's live link (2026-12-13): a post that quotes an X Article.
describe('quoted article, live shape (2026-12-13)', () => {
  it('asks X for the quoted post author, so a quote is not reported as author_missing', async () => {
    const { xApiSource } = await import('../src/index.ts')
    const urls: URL[] = []
    const fake = (async (u: URL | string) => {
      urls.push(new URL(u))
      return new Response('{}', { status: 500 })
    }) as typeof fetch
    const xs = xApiSource('t', { fetch: fake })
    await xs.lookup('2060000000000000001')
    await xs.conversation('2060000000000000010', 'ada_example')
    const expansions = urls.map((u) => u.searchParams.get('expansions')?.split(',') ?? [])
    // Both the lookup and thread search ask for it (each accepted on a live call, 2026-12-13).
    expect(expansions[0]).toContain('referenced_posts.id.author_id')
    expect(expansions[1]).toContain('referenced_posts.id.author_id')
  })

  it("keeps a quoted article's body and title, which X sends inside the quoted post", async () => {
    const r = await ingest(
      { url: 'https://x.com/ada_example/status/2060000000000000090' },
      {
        source: recordedSource(
          {
            lookups: {
              '2060000000000000090': {
                status: 200,
                body: {
                  data: {
                    ...base,
                    id: '2060000000000000090',
                    conversation_id: '2060000000000000090',
                    text: 'Read this.',
                    referenced_posts: [{ type: 'quoted', id: '2060000000000000091' }],
                  },
                  includes: {
                    users: [ADA, BEN],
                    posts: [
                      {
                        ...base,
                        author_id: BEN.id,
                        id: '2060000000000000091',
                        conversation_id: '2060000000000000091',
                        text: 'https://t.co/art',
                        article_title: { title: 'Search notes' },
                        article: { title: 'Search notes', plain_text: 'First paragraph.\n\nSecond paragraph.' },
                      },
                    ],
                  },
                },
              },
            },
          },
          { trust: 'fixture' },
        ),
        now: NOW,
      },
    )
    expect(r.reasons).not.toContain('author_missing')
    expect(r.reasons).not.toContain('article_body_missing')
    expect(r.reasons).toEqual(expect.arrayContaining(['article_structure_unavailable', 'article_text_unverified']))
    const md = render(r, 'markdown')
    expect(md).toContain('Search notes')
    expect(md).toContain('> First paragraph.')
    expect(md).toContain('> Second paragraph.')
  })
})
