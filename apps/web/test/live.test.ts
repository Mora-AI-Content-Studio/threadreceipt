// The site's live path: kill switch, per-IP limit, daily budget, and the token staying server-side.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { convertUrl } from '../lib/convert'
import { liveGate, resetLiveState } from '../lib/live'

const SECRET = 'live-test-token-never-shown-91c2'
const P01 = JSON.parse(readFileSync(new URL('../../../fixtures/recordings/P01.json', import.meta.url), 'utf8')).lookups[
  '2060000000000000001'
].body

let base = ''
let calls = 0
const server = createServer((req, res) => {
  calls++
  const ok = req.headers.authorization === `Bearer ${SECRET}`
  res.writeHead(ok ? 200 : 401, { 'content-type': 'application/json' })
  res.end(JSON.stringify(ok ? P01 : { title: 'Unauthorized' }))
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
})

const env = (extra: Record<string, string> = {}) => ({
  LIVE_CONVERSION: 'on',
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

  it('fails closed before a conversion that could cross the daily budget', async () => {
    const e = env({ LIVE_DAILY_REQUESTS: '4', LIVE_PER_IP_PER_MIN: '100' })
    const first = await convertUrl(LINK, false, NOW, () => liveGate('4.4.4.4', e))
    expect(first.kind).toBe('result')
    // 1 request used; another conversion could need 3 more, which reaches 4: allowed.
    expect((await convertUrl(LINK, false, NOW, () => liveGate('4.4.4.4', e))).kind).toBe('result')
    // 2 used; 2 + 3 > 4: refused before any call.
    const before = calls
    expect(await convertUrl(LINK, false, NOW, () => liveGate('4.4.4.4', e))).toEqual({ kind: 'budget-used', url: LINK })
    expect(calls).toBe(before)
  })

  it('samples never touch the live budget', async () => {
    const e = env({ LIVE_DAILY_REQUESTS: '0' })
    const r = await convertUrl('https://x.com/ada_example/status/2060000000000000005', false, NOW, () =>
      liveGate('5.5.5.5', e),
    )
    expect(r.kind).toBe('result')
    expect(calls).toBe(0)
  })
})
