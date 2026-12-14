// The metered source on its own: any recording, threads included, through a ledger that records what it was asked.
import { readFileSync } from 'node:fs'
import { ingest, recordedSource, worstCaseUsd, type XSource } from 'threadreceipt'
import { describe, expect, it } from 'vitest'
import { meteredSource, type SpendLedger } from '../lib/metering'

const NOW = '2026-12-10T00:00:00.000Z'
const PAGE = 25
const recording = (id: string) =>
  JSON.parse(readFileSync(new URL(`../../../fixtures/recordings/${id}.json`, import.meta.url), 'utf8'))
// T05: a thread longer than the search limit, so one lookup and four search pages.
const T05 = { url: 'https://x.com/ada_example/status/2060000000000000010', recording: recording('T05') }

/** An inner source that counts the calls that reach it. */
function counted(inner: XSource) {
  const seen = { calls: 0 }
  const source: XSource = {
    ...inner,
    lookup: (id) => {
      seen.calls++
      return inner.lookup(id)
    },
    conversation: (r, h, t) => {
      seen.calls++
      return inner.conversation(r, h, t)
    },
  }
  return { source, seen }
}

/** A ledger that refuses after `maxReserves` reservations, recording every reserve and settle. */
function ledger(maxReserves = Number.POSITIVE_INFINITY) {
  const log: string[] = []
  let committed = 0
  let reserves = 0
  const l: SpendLedger = {
    reserve(usd) {
      if (reserves >= maxReserves) {
        log.push(`refuse ${usd.toFixed(3)}`)
        return false
      }
      reserves++
      committed += usd
      log.push(`reserve ${usd.toFixed(3)}`)
      return true
    },
    settle(reserved, actual) {
      committed += actual - reserved
      log.push(`settle ${reserved.toFixed(3)}->${actual.toFixed(3)}`)
    },
  }
  return { ledger: l, log, committed: () => committed }
}

describe('metered source', () => {
  it('meters every call of a four-page thread and changes nothing in the result', async () => {
    const plain = await ingest({ url: T05.url }, { scope: 'thread', now: NOW, source: recordedSource(T05.recording) })
    const { ledger: l, log, committed } = ledger()
    const m = meteredSource(recordedSource(T05.recording), l, PAGE)
    const metered = await ingest({ url: T05.url }, { scope: 'thread', now: NOW, source: m.source })
    expect(metered).toEqual(plain)
    expect(m.refusal()).toBeNull()
    const reserves = log.filter((e) => e.startsWith('reserve'))
    expect(reserves).toEqual([
      `reserve ${worstCaseUsd(1).toFixed(3)}`,
      ...Array.from({ length: 4 }, () => `reserve ${worstCaseUsd(PAGE).toFixed(3)}`),
    ])
    expect(log.filter((e) => e.startsWith('settle'))).toHaveLength(5)
    // Settled at what each response returned, far under the worst case.
    expect(committed()).toBeGreaterThan(0)
    expect(committed()).toBeLessThan(worstCaseUsd(1))
  })

  it('stops a thread when the budget runs out part-way and says so', async () => {
    // Room for the lookup and one search page, not a second.
    const { ledger: l, log } = ledger(2)
    const { source, seen } = counted(recordedSource(T05.recording))
    const m = meteredSource(source, l, PAGE)
    await ingest({ url: T05.url }, { scope: 'thread', now: NOW, source: m.source })
    expect(m.refusal()).toBe('budget')
    expect(log.some((e) => e.startsWith('refuse'))).toBe(true)
    // Refused calls never reached the inner source.
    expect(seen.calls).toBe(log.filter((e) => e.startsWith('reserve')).length)
  })

  it('reports the store being down, and never calls X', async () => {
    const down: SpendLedger = {
      reserve: async () => {
        throw new Error('down')
      },
      settle: () => {},
    }
    const { source, seen } = counted(recordedSource(T05.recording))
    const m = meteredSource(source, down, PAGE)
    await ingest({ url: T05.url }, { scope: 'thread', now: NOW, source: m.source })
    expect(m.refusal()).toBe('store-down')
    expect(seen.calls).toBe(0)
  })

  it('ranks the store being down above a full budget', async () => {
    let n = 0
    const mixed: SpendLedger = {
      // The first reserve is refused for budget, the next finds the store down.
      reserve: async () => {
        n++
        if (n === 1) return false
        throw new Error('down')
      },
      settle: () => {},
    }
    const m = meteredSource(recordedSource(T05.recording), mixed, PAGE)
    await m.source.lookup('2060000000000000010')
    expect(m.refusal()).toBe('budget')
    await m.source.lookup('2060000000000000010')
    expect(m.refusal()).toBe('store-down')
  })

  it('settles an unreadable or failed response at its worst case', async () => {
    const { ledger: l, log } = ledger()
    const broken: XSource = {
      label: 'x',
      trust: 'live',
      lookup: async () => ({ status: 200, body: { data: [], includes: { users: { length: 'x' } } } }),
      conversation: async () => ({ status: 503, body: null }),
    }
    const m = meteredSource(broken, l, PAGE)
    await m.source.lookup('1')
    await m.source.conversation('1', 'a')
    const w1 = worstCaseUsd(1).toFixed(3)
    const wp = worstCaseUsd(PAGE).toFixed(3)
    expect(log).toEqual([`reserve ${w1}`, `settle ${w1}->${w1}`, `reserve ${wp}`, `settle ${wp}->${wp}`])
  })

  it('returns the response when the settle fails', async () => {
    const flaky: SpendLedger = {
      reserve: () => true,
      settle: async () => {
        throw new Error('down')
      },
    }
    const m = meteredSource(recordedSource(T05.recording), flaky, PAGE)
    expect((await m.source.lookup('2060000000000000010')).status).toBe(200)
    expect(m.refusal()).toBeNull()
  })

  it('settles even when the inner call throws', async () => {
    const { ledger: l, log } = ledger()
    const throwing: XSource = {
      label: 'x',
      trust: 'live',
      lookup: async () => {
        throw new Error('boom')
      },
      conversation: async () => ({ status: 200, body: null }),
    }
    const m = meteredSource(throwing, l, PAGE)
    await expect(m.source.lookup('1')).rejects.toThrow('boom')
    const w1 = worstCaseUsd(1).toFixed(3)
    expect(log).toEqual([`reserve ${w1}`, `settle ${w1}->${w1}`])
  })
})
