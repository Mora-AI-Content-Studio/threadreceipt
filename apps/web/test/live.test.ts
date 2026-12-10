// The site's live path: kill switch, per-IP limit, total USD budget, and the token staying server-side.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { convertUrl } from '../lib/convert'
import { CONVERSION_WORST_USD, liveGate, liveSpend, resetLiveState } from '../lib/live'

const SECRET = 'live-test-token-never-shown-91c2'
const P01 = JSON.parse(readFileSync(new URL('../../../fixtures/recordings/P01.json', import.meta.url), 'utf8')).lookups[
  '2060000000000000001'
].body

let base = ''
let calls = 0
let mode: 'ok' | 'unreadable' = 'ok'
let delayMs = 0
const server = createServer((req, res) => {
  calls++
  const ok = req.headers.authorization === `Bearer ${SECRET}`
  setTimeout(() => {
    res.writeHead(ok ? 200 : 401, { 'content-type': 'application/json' })
    res.end(mode === 'unreadable' ? 'not json' : JSON.stringify(ok ? P01 : { title: 'Unauthorized' }))
  }, delayMs)
})
beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  const a = server.address()
  base = typeof a === 'object' && a ? `http://127.0.0.1:${a.port}` : ''
})
afterAll(() => server.close())
beforeEach(() => {
  resetLiveState()
  calls = 0
  mode = 'ok'
  delayMs = 0
})

const env = (extra: Record<string, string> = {}) => ({
  LIVE_CONVERSION: 'on',
  LIVE_BUDGET_USD: '5',
  X_BEARER_TOKEN: SECRET,
  X_API_BASE_URL: base,
  ...extra,
})
const LINK = 'https://x.com/ada_example/status/2060000000000000001'
const NOW = '2026-12-10T00:00:00.000Z'

describe('live gate', () => {
  it('is off without the switch or without a token', () => {
    expect(liveGate('1.1.1.1', { X_BEARER_TOKEN: SECRET })).toEqual({ ok: false, reason: 'off' })
    expect(liveGate('1.1.1.1', { LIVE_CONVERSION: 'on' })).toEqual({ ok: false, reason: 'off' })
  })

  it('a live link converts, is marked live, and never shows the token', async () => {
    const r = await convertUrl(LINK, false, NOW, () => liveGate('1.1.1.1', env()))
    if (r.kind !== 'result') throw new Error(r.kind)
    expect(r.live).toBe(true)
    expect(r.result.status).toBe('complete')
    expect(r.result.provenance.retrievedFrom).toBe('x-api')
    expect(JSON.stringify(r)).not.toContain(SECRET)
    expect(calls).toBe(1)
  })

  it('limits each address per minute', async () => {
    const e = env({ LIVE_PER_IP_PER_MIN: '2' })
    const t = Date.parse(NOW)
    expect(liveGate('2.2.2.2', e, t).ok).toBe(true)
    expect(liveGate('2.2.2.2', e, t + 1).ok).toBe(true)
    expect(liveGate('2.2.2.2', e, t + 2)).toEqual({ ok: false, reason: 'rate' })
    expect(liveGate('3.3.3.3', e, t + 3).ok).toBe(true)
    expect(liveGate('2.2.2.2', e, t + 61_000).ok).toBe(true)
  })

  it('is closed with no budget set', () => {
    const { LIVE_BUDGET_USD: _b, ...e } = env()
    expect(liveGate('6.6.6.6', e)).toEqual({ ok: false, reason: 'budget' })
  })

  it('charges an unreadable response at its worst case and refuses a conversion that could cross the total', async () => {
    mode = 'unreadable'
    const e = env({ LIVE_BUDGET_USD: '1.8', LIVE_PER_IP_PER_MIN: '100' })
    await convertUrl(LINK, false, NOW, () => liveGate('4.4.4.4', e))
    expect(liveSpend().spentUsd).toBeCloseTo(0.195, 6)
    // 0.195 spent + 1.665 worst case for the next conversion > 1.8: refused before any call.
    const before = calls
    expect(await convertUrl(LINK, false, NOW, () => liveGate('4.4.4.4', e))).toEqual({ kind: 'budget-used', url: LINK })
    expect(calls).toBe(before)
  })

  it('settles a readable response at its billed cost', async () => {
    await convertUrl(LINK, false, NOW, () => liveGate('7.7.7.7', env()))
    expect(liveSpend().spentUsd).toBeLessThan(0.05)
    expect(liveSpend().reservedUsd).toBe(0)
  })

  it('never spends past the budget when conversions run at once', async () => {
    delayMs = 50
    const budget = CONVERSION_WORST_USD + 0.1
    const e = env({ LIVE_BUDGET_USD: String(budget), LIVE_PER_IP_PER_MIN: '100' })
    mode = 'unreadable'
    const runs = await Promise.all(
      Array.from({ length: 12 }, () => convertUrl(LINK, false, NOW, () => liveGate('8.8.8.8', e))),
    )
    expect(runs.length).toBe(12)
    // Each lookup reserves 0.195 before it starts: at most floor(1.765 / 0.195) = 9 reach X.
    expect(calls).toBeLessThanOrEqual(9)
    expect(liveSpend().spentUsd).toBeLessThanOrEqual(budget)
  })

  it('samples never touch the live budget', async () => {
    const e = env({ LIVE_BUDGET_USD: '0' })
    const r = await convertUrl('https://x.com/ada_example/status/2060000000000000005', false, NOW, () =>
      liveGate('5.5.5.5', e),
    )
    expect(r.kind).toBe('result')
    expect(calls).toBe(0)
  })
})

describe('live gate, review fixes', () => {
  it('a configuration error turns live off instead of reaching the visitor', () => {
    expect(liveGate('9.9.9.9', env({ X_API_BASE_URL: 'https://evil.example' }))).toEqual({ ok: false, reason: 'off' })
  })

  it('a sample link in other letter case still finds the sample and makes no call', async () => {
    const r = await convertUrl('https://x.com/Ada_Example/status/2060000000000000005', false, NOW, () =>
      liveGate('10.0.0.1', env()),
    )
    if (r.kind !== 'result') throw new Error(r.kind)
    expect(r.sample).not.toBeNull()
    expect(calls).toBe(0)
  })
})

describe('live gate, budget refused part-way', () => {
  it('reports budget-used, not an X rate limit', async () => {
    // Pass the gate on one conversion's worst case, then spend from another caller so the next lookup is refused.
    const e = env({ LIVE_BUDGET_USD: String(CONVERSION_WORST_USD), LIVE_PER_IP_PER_MIN: '100' })
    const gate = liveGate('11.0.0.1', e)
    if (!gate.ok) throw new Error(gate.reason)
    mode = 'unreadable'
    const other = liveGate('11.0.0.2', e)
    if (!other.ok) throw new Error(other.reason)
    for (let i = 0; i < 8; i++) await other.source.lookup('2060000000000000001')
    const r = await convertUrl(LINK, false, NOW, () => gate)
    expect(r).toEqual({ kind: 'budget-used', url: LINK })
  })
})

describe('live gate, search pages', () => {
  it('passes the next-page token through to X', async () => {
    const seen: (string | null)[] = []
    const e = env({ LIVE_PER_IP_PER_MIN: '100' })
    const original = globalThis.fetch
    globalThis.fetch = (async (u: URL) => {
      seen.push(new URL(u).searchParams.get('next_token'))
      return new Response('{"meta":{"result_count":0}}', { status: 200 })
    }) as unknown as typeof fetch
    try {
      const gate = liveGate('12.0.0.1', e)
      if (!gate.ok) throw new Error(gate.reason)
      await gate.source.conversation('2060000000000000010', 'ada_example', 'page-two')
    } finally {
      globalThis.fetch = original
    }
    expect(seen).toEqual(['page-two'])
  })
})
