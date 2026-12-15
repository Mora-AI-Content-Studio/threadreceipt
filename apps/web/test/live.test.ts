// The site's live path: kill switch, per-IP limit, total USD budget, and the token staying server-side.

import { execFileSync, spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { convertUrl } from '../lib/convert'
import {
  CONVERSION_WORST_USD,
  liveConfigured,
  liveGate,
  liveSpend,
  redisSpendStore,
  resetLiveState,
  SPEND_SCRIPTS,
  type SpendStore,
  spendKey,
} from '../lib/live'

const SECRET = 'live-test-token-never-shown-91c2'
const P01 = JSON.parse(readFileSync(new URL('../../../fixtures/recordings/P01.json', import.meta.url), 'utf8')).lookups[
  '2060000000000000001'
].body

let base = ''
let calls = 0
let mode: 'ok' | 'unreadable' = 'ok'
let delayMs = 0
// FxTwitter requests (/2/status/{id}) go to the same stand-in. By default it can't find the post, so the metered X
// fallback runs as before; fxPost makes it answer instead. fxAuth records any Authorization header FxTwitter got.
let fxPost: unknown = null
const fxAuth: (string | undefined)[] = []
const server = createServer((req, res) => {
  if (req.url?.startsWith('/2/status/')) {
    fxAuth.push(req.headers.authorization)
    res.writeHead(fxPost ? 200 : 404, { 'content-type': 'application/json' })
    res.end(JSON.stringify(fxPost ? { code: 200, message: 'OK', status: fxPost } : { code: 404, message: 'NOT_FOUND' }))
    return
  }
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
  fxPost = null
  fxAuth.length = 0
})

const env = (extra: Record<string, string> = {}) => ({
  LIVE_CONVERSION: 'on',
  LIVE_BUDGET_USD: '5',
  X_BEARER_TOKEN: SECRET,
  X_API_BASE_URL: base,
  FXTWITTER_BASE_URL: base,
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

  it('with no budget set, reads only through FxTwitter (no metered fallback)', () => {
    const { LIVE_BUDGET_USD: _b, ...e } = env()
    const g = liveGate('6.6.6.6', e)
    if (!g.ok) throw new Error(g.reason)
    expect(g.fallback).toBeUndefined()
    expect(g.budgetSpent).toBe(true)
    expect(g.source.label).toBe('fxtwitter')
  })

  it('with the budget spent, a post FxTwitter can read is still shown, and X is never called', async () => {
    fxPost = {
      type: 'status',
      id: '2060000000000000001',
      text: 'Read for free.',
      raw_text: { text: 'Read for free.', facets: [] },
      author: { id: '2400000000000000001', name: 'Ada Example', screen_name: 'ada_example' },
      created_timestamp: 1763632800,
      replying_to: null,
      media: {},
    }
    const r = await convertUrl(LINK, false, NOW, () => liveGate('9.9.9.9', env({ LIVE_BUDGET_USD: '0' })))
    if (r.kind !== 'result') throw new Error(r.kind)
    expect(r.result.provenance.retrievedFrom).toBe('fxtwitter')
    expect(calls).toBe(0)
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
    if (!other.ok || !other.fallback) throw new Error('no metered fallback')
    for (let i = 0; i < 8; i++) await other.fallback.lookup('2060000000000000001')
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
      if (!gate.ok || !gate.fallback) throw new Error('no metered fallback')
      await gate.fallback.conversation('2060000000000000010', 'ada_example', 'page-two')
    } finally {
      globalThis.fetch = original
    }
    expect(seen).toEqual(['page-two'])
  })
})

// A store with the Redis script's rules: check every key, then add to every key, in integer micro-dollars.
function fakeStore() {
  const counters = new Map<string, number>()
  const store: SpendStore = {
    async reserve(keys, micros, caps) {
      if (keys.some((k, i) => (counters.get(k) ?? 0) + micros > (caps[i] ?? -1))) return false
      for (const k of keys) counters.set(k, (counters.get(k) ?? 0) + micros)
      return true
    },
    async adjust(keys, micros) {
      for (const k of keys) counters.set(k, (counters.get(k) ?? 0) + micros)
    },
  }
  return { store, counters }
}
const shared = (extra: Record<string, string> = {}) =>
  env({
    LIVE_BUDGET_USD: '0',
    LIVE_MONTHLY_BUDGET_USD: '5',
    LIVE_DAILY_BUDGET_USD: '2',
    LIVE_PER_IP_PER_MIN: '100',
    ...extra,
  })
const DEC = Date.parse('2026-12-15T00:00:00Z')
const MONTH = spendKey('2026-12')
const DAY = spendKey('2026-12-15')

describe('live gate, shared budget', () => {
  it('is off on Vercel without the shared store', () => {
    expect(liveGate('20.0.0.1', shared({ VERCEL: '1' }), DEC, null)).toEqual({ ok: false, reason: 'off' })
  })

  it('reads LIVE_MONTHLY_BUDGET_USD, not the in-memory total, when the store is set', () => {
    const { store } = fakeStore()
    const e = shared({ LIVE_MONTHLY_BUDGET_USD: '0', LIVE_BUDGET_USD: '50' })
    const g = liveGate('20.0.0.2', e, DEC, store)
    expect(g.ok && g.budgetSpent && !g.fallback).toBe(true)
  })

  it('takes a cap over $50 for a typo and gives no metered fallback', () => {
    const { store } = fakeStore()
    const g = liveGate('20.0.0.9', shared({ LIVE_MONTHLY_BUDGET_USD: '5e3' }), DEC, store)
    expect(g.ok && g.budgetSpent && !g.fallback).toBe(true)
  })

  it('reserves the worst case on the month and the day, then settles both at the billed cost', async () => {
    const { store, counters } = fakeStore()
    const r = await convertUrl(LINK, false, NOW, () => liveGate('20.0.0.3', shared(), DEC, store))
    expect(r.kind).toBe('result')
    const spent = counters.get(MONTH) ?? 0
    expect(spent).toBeGreaterThan(0)
    expect(spent).toBeLessThan(195_000) // billed, not the $0.195 worst case
    expect(counters.get(DAY)).toBe(spent)
    expect(liveSpend()).toEqual({ spentUsd: 0, reservedUsd: 0 }) // nothing on the instance
  })

  it('refuses once the month is spent, for any gate on the shared store', async () => {
    const { store, counters } = fakeStore()
    const first = await convertUrl(LINK, false, NOW, () => liveGate('20.0.0.4', shared(), DEC, store))
    expect(first.kind).toBe('result')
    counters.set(MONTH, 4_900_000)
    const second = await convertUrl(LINK, false, NOW, () => liveGate('20.0.0.40', shared(), DEC, store))
    expect(second).toEqual({ kind: 'budget-used', url: LINK })
    expect(calls).toBe(1)
  })

  it('refuses once the day is spent, with the month to spare', async () => {
    const { store, counters } = fakeStore()
    counters.set(DAY, 1_900_000)
    const r = await convertUrl(LINK, false, NOW, () => liveGate('20.0.0.8', shared(), DEC, store))
    expect(r).toEqual({ kind: 'budget-used', url: LINK })
    expect(calls).toBe(0)
  })

  it('starts a new month and day on fresh counters', async () => {
    const { store, counters } = fakeStore()
    counters.set(MONTH, 5_000_000)
    const jan = Date.parse('2027-01-01T00:00:01Z')
    const r = await convertUrl(LINK, false, NOW, () => liveGate('20.0.0.5', shared(), jan, store))
    expect(r.kind).toBe('result')
    expect(counters.get(spendKey('2027-01')) ?? 0).toBeGreaterThan(0)
  })

  it('shows an error, not "budget used", when the store fails, and never reaches X', async () => {
    const broken: SpendStore = {
      reserve: async () => {
        throw new Error('down')
      },
      adjust: async () => {},
    }
    const r = await convertUrl(LINK, false, NOW, () => liveGate('20.0.0.6', shared(), DEC, broken))
    expect(r).toEqual({ kind: 'error', url: LINK })
    expect(calls).toBe(0)
  })

  it('keeps the worst case counted when the settle fails', async () => {
    const { store, counters } = fakeStore()
    const flaky: SpendStore = { reserve: store.reserve, adjust: async () => Promise.reject(new Error('down')) }
    await convertUrl(LINK, false, NOW, () => liveGate('20.0.0.7', shared(), DEC, flaky))
    expect(counters.get(MONTH)).toBe(195_000)
  })
})

describe('the gate pre-check', () => {
  it('covers the first three calls only, so the $5 monthly cap can hold a conversion', () => {
    // The linked post, the root and one search page of 25. Later calls are reserved one by one. Pricing all
    // MAX_THREAD_REQUESTS calls up front ($5.88 at this page size) would switch live off under a $5 cap.
    expect(CONVERSION_WORST_USD).toBeCloseTo(1.665, 6)
  })
})

describe('liveConfigured', () => {
  const kv = { KV_REST_API_URL: 'https://kv.example', KV_REST_API_TOKEN: 't' }
  it('needs the switch and the token', () => {
    expect(liveConfigured({ X_BEARER_TOKEN: 'x' })).toBe(false)
    expect(liveConfigured({ LIVE_CONVERSION: 'on' })).toBe(false)
  })
  it('needs the store on Vercel', () => {
    expect(liveConfigured({ LIVE_CONVERSION: 'on', X_BEARER_TOKEN: 'x', VERCEL: '1' })).toBe(false)
  })
  it('needs caps that can hold one conversion when the store is set', () => {
    const on = { LIVE_CONVERSION: 'on', X_BEARER_TOKEN: 'x', VERCEL: '1', ...kv }
    expect(liveConfigured(on)).toBe(false)
    expect(liveConfigured({ ...on, LIVE_MONTHLY_BUDGET_USD: '5', LIVE_DAILY_BUDGET_USD: '2' })).toBe(true)
    expect(liveConfigured({ ...on, LIVE_MONTHLY_BUDGET_USD: '5', LIVE_DAILY_BUDGET_USD: '0.5' })).toBe(false)
    expect(liveConfigured({ ...on, LIVE_MONTHLY_BUDGET_USD: '500' })).toBe(false)
  })
})

describe('redisSpendStore', () => {
  const reply = (status: number, body: unknown) =>
    (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch
  const store = (f: typeof fetch) => redisSpendStore('https://kv.example', 't', f)
  it('reserves only on a result of 1', async () => {
    expect(await store(reply(200, { result: 1 })).reserve(['a'], 1, [5])).toBe(true)
    expect(await store(reply(200, { result: 0 })).reserve(['a'], 1, [5])).toBe(false)
    expect(await store(reply(200, { result: '1' })).reserve(['a'], 1, [5])).toBe(false)
  })
  it('throws on an error reply, a bad status or a reply without a result', async () => {
    await expect(store(reply(200, { error: 'WRONGPASS' })).reserve(['a'], 1, [5])).rejects.toThrow()
    await expect(store(reply(401, { result: 1 })).reserve(['a'], 1, [5])).rejects.toThrow()
    await expect(store(reply(200, {})).reserve(['a'], 1, [5])).rejects.toThrow()
  })
  it('sends the token as a bearer header and one script for every key', async () => {
    let seen: { auth: string | null; body: unknown } | null = null
    const spy = (async (_u: string, init: RequestInit) => {
      seen = { auth: new Headers(init.headers).get('authorization'), body: JSON.parse(String(init.body)) }
      return new Response('{"result":1}')
    }) as unknown as typeof fetch
    await redisSpendStore('https://kv.example', 'tok', spy).reserve([MONTH, DAY], 195_000, [5_000_000, 2_000_000])
    expect(seen).toMatchObject({
      auth: 'Bearer tok',
      body: ['EVAL', SPEND_SCRIPTS.reserve, 2, MONTH, DAY, 195_000, 5_000_000, 2_000_000],
    })
  })
  it('refuses a negative or fractional amount, or mismatched caps, without calling the store', async () => {
    let n = 0
    const count = (async () => {
      n++
      return new Response('{"result":1}')
    }) as unknown as typeof fetch
    expect(await store(count).reserve(['a'], -1, [5])).toBe(false)
    expect(await store(count).reserve(['a'], 1.5, [5])).toBe(false)
    expect(await store(count).reserve(['a', 'b'], 1, [5])).toBe(false)
    expect(n).toBe(0)
  })
})

// The Lua scripts themselves, on a real Redis. Runs where redis-server is installed (not in CI).
const hasRedis = (() => {
  try {
    execFileSync('redis-server', ['--version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
})()
describe.skipIf(!hasRedis)('spend scripts on a real Redis', () => {
  const port = 6390 + Math.floor(Math.random() * 500)
  let proc: ReturnType<typeof spawn> | null = null
  const cli = (...args: (string | number)[]) =>
    execFileSync('redis-cli', ['-p', String(port), ...args.map(String)], { encoding: 'utf8' }).trim()
  beforeAll(async () => {
    proc = spawn('redis-server', ['--port', String(port), '--save', '', '--appendonly', 'no'], { stdio: 'ignore' })
    for (let i = 0; i < 50; i++) {
      try {
        if (cli('PING') === 'PONG') return
      } catch {}
      await new Promise((r) => setTimeout(r, 50))
    }
  })
  afterAll(() => {
    proc?.kill()
  })
  it('checks every key before adding to any, and settles every key', () => {
    const eval_ = (script: string, keys: string[], ...args: number[]) =>
      cli('EVAL', script, keys.length, ...keys, ...args)
    expect(eval_(SPEND_SCRIPTS.reserve, ['m', 'd'], 195_000, 600_000, 400_000)).toBe('1')
    expect(eval_(SPEND_SCRIPTS.reserve, ['m', 'd'], 195_000, 600_000, 400_000)).toBe('1')
    // The day cap (400000) would be crossed: nothing is added to either key.
    expect(eval_(SPEND_SCRIPTS.reserve, ['m', 'd'], 195_000, 600_000, 400_000)).toBe('0')
    expect([cli('GET', 'm'), cli('GET', 'd')]).toEqual(['390000', '390000'])
    expect(eval_(SPEND_SCRIPTS.adjust, ['m', 'd'], -180_000)).toBe('1')
    expect([cli('GET', 'm'), cli('GET', 'd')]).toEqual(['210000', '210000'])
  })
})

describe('live gate, FxTwitter first (ADR 0010)', () => {
  const fx = {
    type: 'status',
    id: '2060000000000000001',
    text: 'A plain post with one line of authored text.',
    raw_text: { text: 'A plain post with one line of authored text.', facets: [] },
    author: { id: '2400000000000000001', name: 'Ada Example', screen_name: 'ada_example' },
    created_timestamp: 1795000000,
    media: { all: [{ type: 'photo', id: '31', url: 'https://pbs.twimg.com/media/a.jpg', width: 10, height: 10 }] },
    reposted_by: null,
  }

  it('answers from FxTwitter without calling or charging X, and never sends FxTwitter the token', async () => {
    fxPost = fx
    const r = await convertUrl(LINK, false, NOW, () => liveGate('13.0.0.1', env({ LIVE_PER_IP_PER_MIN: '100' })))
    if (r.kind !== 'result') throw new Error(r.kind)
    expect(r.result.provenance.retrievedFrom).toBe('fxtwitter')
    expect(r.result.reasons).toContain('third_party_unverified')
    expect(r.markdown).toContain('Image: <https://pbs.twimg.com/media/a.jpg>')
    expect(calls).toBe(0)
    expect(liveSpend()).toEqual({ spentUsd: 0, reservedUsd: 0 })
    expect(fxAuth).toEqual([undefined])
    expect(r.markdown + r.json).not.toContain(SECRET)
  })

  it('falls back to X, metered, when FxTwitter cannot find the post', async () => {
    const r = await convertUrl(LINK, false, NOW, () => liveGate('13.0.0.2', env({ LIVE_PER_IP_PER_MIN: '100' })))
    if (r.kind !== 'result') throw new Error(r.kind)
    expect(r.result.status).toBe('complete')
    expect(calls).toBe(1)
    expect(liveSpend().spentUsd).toBeGreaterThan(0)
    expect(fxAuth).toEqual([undefined])
  })
})
