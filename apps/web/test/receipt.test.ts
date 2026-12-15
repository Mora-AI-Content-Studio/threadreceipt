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
    // The badge carries the status label only, with its capitals; the rows say why.
    expect(pill(r, rows).text).toBe('Partial')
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

  it('images that came back as links are one row, not a tick and a warning about the same images', async () => {
    const s = SAMPLES.find((x) => x.id === 'P05')
    if (!s) throw new Error('P05')
    const out = await convertUrl(s.url, false, NOW)
    if (out.kind !== 'result') throw new Error(out.kind)
    const photo = {
      kind: 'photo',
      url: 'https://pbs.twimg.com/media/a.jpg',
      previewUrl: null,
      streamUrl: null,
      alt: null,
      width: null,
      height: null,
      durationMs: null,
    } as const
    const first = out.result.items[0]
    if (!first) throw new Error('no item')
    const r = {
      ...out.result,
      reasons: ['media_linked'],
      items: [{ ...first, media: [photo, photo] }],
    } as typeof out.result
    const rows = receipt(r, text).filter((x) => x.key === 'media' || x.key === 'media_linked')
    expect(rows).toEqual([
      { key: 'media_linked', level: 'limit', title: '2 images or videos, as links', detail: text.media_linked },
    ])
  })

  it('one status has one badge colour, whatever its rows', async () => {
    // A01 is partial with only limit rows, A05 partial with a lost row: both are the partial tone.
    for (const id of ['A01', 'A05', 'T31']) {
      const r = await run(id)
      expect(pill(r, receipt(r, text)).tone).toBe('warning')
    }
  })

  it('a status label keeps its capitals and names no row', async () => {
    const r = await run('T31')
    expect(pill(r, receipt(r, text)).text).toBe('Partial')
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
