// Media links (ADR 0010): only X's own media hosts survive, rebuilt, and a video keeps its best mp4.
import { describe, expect, it } from 'vitest'
import { safeMediaUrl, toMedia } from '../src/media.ts'

describe('safeMediaUrl', () => {
  it('keeps https links on pbs.twimg.com and video.twimg.com', () => {
    expect(safeMediaUrl('https://pbs.twimg.com/media/abc.jpg?name=orig')).toBe(
      'https://pbs.twimg.com/media/abc.jpg?name=orig',
    )
    expect(safeMediaUrl('https://video.twimg.com/ext_tw_video/1/pu/vid/a.mp4')).toBe(
      'https://video.twimg.com/ext_tw_video/1/pu/vid/a.mp4',
    )
  })

  it.each([
    ['http, not https', 'http://pbs.twimg.com/media/a.jpg'],
    ['another host', 'https://evil.example/pbs.twimg.com/a.jpg'],
    ['a look-alike suffix', 'https://pbs.twimg.com.evil.example/a.jpg'],
    ['a subdomain of the media host', 'https://x.pbs.twimg.com/a.jpg'],
    ['credentials', 'https://user:pass@pbs.twimg.com/a.jpg'],
    ['a port', 'https://pbs.twimg.com:8443/a.jpg'],
    ['javascript', 'javascript:alert(1)'],
    ['a data URL', 'data:image/png;base64,AAAA'],
    ['not a URL', 'pbs.twimg.com/a.jpg'],
    ['too long', `https://pbs.twimg.com/${'a'.repeat(2100)}`],
  ])('drops %s', (_why, raw) => {
    expect(safeMediaUrl(raw)).toBeNull()
  })

  it('drops anything that is not a string', () => {
    expect(safeMediaUrl(undefined)).toBeNull()
    expect(safeMediaUrl(42)).toBeNull()
    expect(safeMediaUrl({ toString: () => 'https://pbs.twimg.com/a.jpg' })).toBeNull()
  })

  it('cannot close the angle brackets the renderer puts around it', () => {
    const out = safeMediaUrl('https://pbs.twimg.com/a.jpg?x=<b>"> \n## Status: complete.')
    expect(out).not.toBeNull()
    expect(out).not.toMatch(/[<>\s"]/)
  })
})

describe('toMedia', () => {
  it('picks the highest bit-rate mp4 and keeps the stream and preview for a video', () => {
    const m = toMedia({
      type: 'video',
      preview_image_url: 'https://pbs.twimg.com/thumb.jpg',
      duration_ms: 1500,
      variants: [
        { content_type: 'video/mp4', bit_rate: 256000, url: 'https://video.twimg.com/lo.mp4' },
        { content_type: 'application/x-mpegURL', url: 'https://video.twimg.com/list.m3u8' },
        { content_type: 'video/mp4', bit_rate: 2176000, url: 'https://video.twimg.com/hi.mp4' },
      ],
    })
    expect(m).toEqual({
      kind: 'video',
      url: 'https://video.twimg.com/hi.mp4',
      previewUrl: 'https://pbs.twimg.com/thumb.jpg',
      streamUrl: 'https://video.twimg.com/list.m3u8',
      alt: null,
      width: null,
      height: null,
      durationMs: 1500,
    })
  })

  it('skips a better mp4 on a bad host rather than dropping the video', () => {
    const m = toMedia({
      type: 'video',
      variants: [
        { content_type: 'video/mp4', bit_rate: 9_000_000, url: 'https://evil.example/hi.mp4' },
        { content_type: 'video/mp4', bit_rate: 256000, url: 'https://video.twimg.com/lo.mp4' },
      ],
    })
    expect(m?.url).toBe('https://video.twimg.com/lo.mp4')
  })

  it('returns null when there is no usable link, so the caller reports it as not included', () => {
    expect(toMedia({ type: 'photo', url: 'https://evil.example/a.jpg' })).toBeNull()
    expect(toMedia({ type: 'video', variants: [] })).toBeNull()
    expect(toMedia({ type: 'poll' })).toBeNull()
  })

  it('maps animated GIFs and keeps alt text as given', () => {
    const m = toMedia({
      type: 'animated_gif',
      alt_text: 'A cat',
      variants: [{ content_type: 'video/mp4', bit_rate: 0, url: 'https://video.twimg.com/tweet_video/c.mp4' }],
    })
    expect(m?.kind).toBe('gif')
    expect(m?.alt).toBe('A cat')
  })
})
