import { REASONS } from 'threadreceipt'
import { describe, expect, it } from 'vitest'
import { convertUrl, SAMPLES } from '../lib/convert'
import { pill, receipt } from '../lib/receipt'

const NOW = '2026-12-13T00:00:00.000Z'
const text = Object.fromEntries(REASONS.map((r) => [r.code, r.text]))
const run = async (id: string) => {
  const s = SAMPLES.find((x) => x.id === id)
  if (!s) throw new Error(id)
  const out = await convertUrl(s.url, s.thread, NOW)
  if (out.kind !== 'result') throw new Error(out.kind)
  return out.result
}

describe('receipt', () => {
  it('a post quoting an article: text, quoted author and article are ticked; the unlinked cover is lost', async () => {
    const r = await run('A05')
    const rows = receipt(r, text)
    expect(rows.filter((x) => x.level === 'ok').map((x) => x.title)).toEqual([
      'Post text, word for word',
      'Quoted post and its author',
      'Quoted article text',
    ])
    // The recording predates the media query: X named the cover image but sent no link for it.
    expect(rows.filter((x) => x.level === 'lost').map((x) => x.key)).toEqual(['media_not_included'])
    expect(rows.filter((x) => x.level === 'limit').map((x) => x.key)).toEqual(
      r.reasons.filter((c) => c !== 'media_not_included'),
    )
    expect(pill(r, rows).text).toBe('Partial: some images or video missing and 2 more')
  })

  it('a complete post has no gaps and a success pill', async () => {
    const r = await run('P05')
    const rows = receipt(r, text)
    expect(rows.every((x) => x.level === 'ok')).toBe(true)
    expect(pill(r, rows).tone).toBe('success')
  })

  it('a thread with a gap names the lost post in the pill', async () => {
    const r = await run('T31')
    const rows = receipt(r, text)
    expect(rows.some((x) => x.level === 'lost' && x.key === 'thread_gap')).toBe(true)
    expect(pill(r, rows).tone).toBe('warning')
  })

  it('every reason gets a row with the core wording as its detail', async () => {
    for (const s of SAMPLES) {
      const out = await convertUrl(s.url, s.thread, NOW)
      if (out.kind !== 'result') continue
      const rows = receipt(out.result, text)
      for (const code of out.result.reasons) expect(rows.find((x) => x.key === code)?.detail).toBe(text[code])
    }
  })
})
