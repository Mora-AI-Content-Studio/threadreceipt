// Metered X source for the site's spend guard (ADR 0004). Wraps any XSource so that every call:
//   1. reserves its worst-case cost on a SpendLedger, and is refused without reaching X if that doesn't fit;
//   2. runs;
//   3. settles at the billed cost, or at the worst case when the call failed or its body can't be read.
// A settle that fails leaves the worst case reserved: over-counting is the safe side.
//
// A refused call answers the core with a stand-in 429 so `ingest` stops asking, and records why. The caller reads
// the reason from `refusal()` after `ingest` returns and shows that, never the stand-in.
import { billedUsd, type RawResponse, worstCaseUsd, type XSource } from 'threadreceipt'

/** Why a conversion was stopped: the budget had no room, or the spend store couldn't be reached. */
export type Refusal = 'budget' | 'store-down'

/** Where reservations are counted. The site has two adapters: the shared Upstash store and an in-memory total. */
export interface SpendLedger {
  /**
   * Sets `usd` aside if it fits under every cap; false when it doesn't. A throw means the store couldn't be reached.
   * Called before any await, so an in-memory adapter that checks and adds synchronously can't be raced.
   */
  reserve(usd: number): boolean | Promise<boolean>
  /** Replaces a reservation of `reservedUsd` with the call's actual cost. A throw keeps the reservation counted. */
  settle(reservedUsd: number, actualUsd: number): void | Promise<void>
}

export type MeteredSource = { source: XSource; refusal: () => Refusal | null }

const STAND_IN: RawResponse = { status: 429, body: { title: 'Budget' } }

/** `searchPageSize` must be the page size `inner` asks X for: it sets each search's worst case. */
export function meteredSource(inner: XSource, ledger: SpendLedger, searchPageSize: number): MeteredSource {
  let budget = false
  let down = false
  const metered = async (worst: number, call: () => Promise<RawResponse>): Promise<RawResponse> => {
    let reserved: boolean
    try {
      reserved = await ledger.reserve(worst)
    } catch {
      down = true
      return STAND_IN
    }
    if (!reserved) {
      budget = true
      return STAND_IN
    }
    let res: RawResponse = { status: 599, body: null }
    try {
      res = await call()
    } finally {
      const billed = res.status === 200 ? billedUsd(res.body) : null
      // Written so a NaN or a negative count charges the worst case rather than less.
      const actual = billed !== null && Number.isFinite(billed) && billed >= 0 ? billed : worst
      try {
        await ledger.settle(worst, actual)
      } catch {
        // The reservation stays counted at the worst case.
      }
    }
    return res
  }
  return {
    // A store that couldn't be reached outranks a full budget: the visitor sees an error, not "budget used".
    refusal: () => (down ? 'store-down' : budget ? 'budget' : null),
    source: {
      label: inner.label,
      trust: inner.trust,
      lookup: (id) => metered(worstCaseUsd(1), () => inner.lookup(id)),
      conversation: (rootId, handle, pageToken) =>
        metered(worstCaseUsd(searchPageSize), () => inner.conversation(rootId, handle, pageToken)),
    },
  }
}
