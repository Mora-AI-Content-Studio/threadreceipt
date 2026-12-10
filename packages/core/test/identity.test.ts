import { describe, expect, it } from 'vitest'
import { InputError, parseXUrl } from '../src/index.ts'

describe('parseXUrl', () => {
  it.each([
    ['https://x.com/ada_example/status/2060000000000000001', 'ada_example'],
    ['https://twitter.com/ada_example/status/2060000000000000001', 'ada_example'],
    ['https://www.x.com/ada_example/status/2060000000000000001', 'ada_example'],
    ['https://mobile.twitter.com/ada_example/status/2060000000000000001', 'ada_example'],
    ['https://mobile.x.com/ada_example/status/2060000000000000001', 'ada_example'],
    ['http://x.com/ada_example/status/2060000000000000001', 'ada_example'],
    ['https://x.com/ada_example/status/2060000000000000001?s=20&t=abc', 'ada_example'],
    ['https://x.com/ada_example/status/2060000000000000001/photo/1', 'ada_example'],
    ['https://x.com/ada_example/status/2060000000000000001/', 'ada_example'],
    ['  https://x.com/ada_example/status/2060000000000000001  ', 'ada_example'],
    ['x.com/ada_example/status/2060000000000000001', 'ada_example'],
  ])('accepts %s', (url, handle) => {
    expect(parseXUrl(url)).toEqual({
      kind: 'post',
      id: '2060000000000000001',
      handle,
      canonicalUrl: `https://x.com/${handle}/status/2060000000000000001`,
    })
  })

  it('accepts /i/web/status/ links without a handle', () => {
    expect(parseXUrl('https://x.com/i/web/status/2060000000000000001')).toEqual({
      kind: 'post',
      id: '2060000000000000001',
      handle: null,
      canonicalUrl: 'https://x.com/i/web/status/2060000000000000001',
    })
  })

  it('recognises /i/article/ links as article links with no post id', () => {
    expect(parseXUrl('https://x.com/i/article/2128540039353139200')).toEqual({
      kind: 'article-link',
      id: null,
      handle: null,
      canonicalUrl: 'https://x.com/i/article/2128540039353139200',
    })
  })

  it.each([
    ['', 'empty'],
    ['not a url', 'not a URL'],
    ['https://example.com/ada/status/1', 'other host'],
    ['https://x.com.evil.example/ada/status/1', 'lookalike host'],
    ['https://user:pass@x.com/ada/status/1', 'userinfo'],
    ['https://x.com:8443/ada/status/1', 'port'],
    ['ftp://x.com/ada/status/1', 'scheme'],
    ['https://x.com/ada', 'profile, not a post'],
    ['https://x.com/ada/status/abc', 'non-numeric id'],
    ['https://x.com/ada/status/123456789012345678901234', 'id too long'],
    ['https://x.com/this_handle_is_far_too_long/status/1', 'handle too long'],
  ])('rejects %s (%s)', (url) => {
    expect(() => parseXUrl(url)).toThrow(InputError)
  })
})
