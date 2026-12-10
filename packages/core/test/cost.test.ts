import { describe, expect, it } from 'vitest'
import { billedUsd, worstCaseUsd, xApiSource } from '../src/index.ts'

describe('cost model', () => {
  it('worst case covers every post and author a request could return, plus expansions', () => {
    expect(worstCaseUsd(1)).toBeCloseTo(0.195, 6)
    expect(worstCaseUsd(25)).toBeCloseTo(1.275, 6)
    expect(worstCaseUsd(100)).toBeCloseTo(4.65, 6)
  })

  it('bills returned posts and users; an unreadable body is null so callers charge the worst case', () => {
    expect(billedUsd({ data: { id: '1' }, includes: { users: [{}], posts: [{}, {}] } })).toBeCloseTo(0.025, 6)
    expect(billedUsd({ data: [{}, {}, {}] })).toBeCloseTo(0.015, 6)
    expect(billedUsd(null)).toBeNull()
    expect(billedUsd('not json')).toBeNull()
    expect(billedUsd({ data: { length: 'x' }, includes: { users: { length: 'many' } } })).toBeNull()
  })

  it('search page size is clamped to 10..100', async () => {
    const seen: string[] = []
    const fake = (async (u: URL) => {
      seen.push(u.searchParams.get('max_results') ?? '')
      return new Response('{}', { status: 200 })
    }) as unknown as typeof fetch
    for (const n of [1, 25, 500]) await xApiSource('t', { fetch: fake, searchPageSize: n }).conversation('1', 'a')
    expect(seen).toEqual(['10', '25', '100'])
  })
})
