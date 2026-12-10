// Findings from the live audit review (2026-12-10), each pinned with the real response shape.
import { describe, expect, it } from 'vitest'
import { ingest, recordedSource, render } from '../src/index.ts'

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
  it("an article's code blocks are kept, after the text, and its media is reported", async () => {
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
            { code: '', content: 'Write a plan.\n```\nnot a fence escape', language: 'text' },
            { code: '', content: '', language: 'bash' },
          ],
        },
      },
    })
    expect(r.reasons).toEqual(
      expect.arrayContaining(['article_structure_unavailable', 'article_text_unverified', 'media_not_included']),
    )
    expect(r.status).toBe('partial')
    const blocks = r.items[0]?.blocks ?? []
    expect(blocks.at(-1)).toEqual({ type: 'code', language: 'text', text: 'Write a plan.\n```\nnot a fence escape' })
    expect(blocks.filter((b) => b.type === 'code')).toHaveLength(1)
    const md = render(r, 'markdown')
    // Quoted, and fenced with more backticks than the content holds, so it can't close early.
    expect(md).toContain('> ````text\n> Write a plan.\n> ```\n> not a fence escape\n> ````')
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
    expect(r.items[0]?.blocks[0]?.text).toBe('Read https://example.com/docs')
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
    expect(r.items[0]?.blocks[0]?.text).toBe('See CLAUDE.md')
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
