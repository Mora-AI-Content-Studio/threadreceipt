// Live conversion guard for the site (ADR 0004). Server only: the key never reaches the browser or the result.
// Imported only by server code (app/actions.ts), never by a client component.
//
//   request ─▶ kill switch (LIVE_CONVERSION !== 'on', or no token)        ─▶ off
//           ─▶ per-IP limit (LIVE_PER_IP_PER_MIN, default 5)              ─▶ rate-limited
//           ─▶ total spend budget in USD (LIVE_BUDGET_USD, default 0)     ─▶ budget-used
//           ─▶ xApiSource(token, search page 25), each call metered:
//                reserve its worst-case cost first (refused if it could cross the budget),
//                then settle at the billed cost, or at the worst case if the call failed or can't be read.
//
// The budget is a total, not a daily allowance, and it is held in this server instance's memory: a cold start or a
// second instance starts again from zero. It limits a burst; it is not the ceiling. The ceiling is the X account's
// prepaid balance with auto-recharge off, which the founder keeps at or under what remains of the $10 cap.
import { billedUsd, type RawResponse, worstCaseUsd, type XSource, xApiSource } from 'threadreceipt'

export type LiveGate =
  | { ok: true; source: XSource; budgetHit: () => boolean }
  | { ok: false; reason: 'off' | 'budget' | 'rate' }

type Env = Record<string, string | undefined>
const MINUTE = 60_000
/** Smaller than the CLI's 100 so one thread search can cost at most worstCaseUsd(25), about $1.28. */
export const SITE_SEARCH_PAGE = 25
/**
 * The gate's pre-check: the linked post, the thread's root and the first search page. Follow-up pages (up to
 * MAX_SEARCH_PAGES in all) are reserved one by one, so a conversion can't spend past the budget either way.
 */
export const CONVERSION_WORST_USD = 2 * worstCaseUsd(1) + worstCaseUsd(SITE_SEARCH_PAGE)

type LiveState = { spentUsd: number; reservedUsd: number; hits: Map<string, number[]> }
// One state per process: Next can bundle this module twice (page and /api/mcp), and both must draw on one budget.
const holder = globalThis as typeof globalThis & { __threadreceiptLive?: LiveState }
holder.__threadreceiptLive ??= { spentUsd: 0, reservedUsd: 0, hits: new Map() }
const state = holder.__threadreceiptLive

function num(v: string | undefined, fallback: number): number {
  const n = Number(v)
  return v !== undefined && v.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : fallback
}

export function liveGate(ip: string, env: Env = process.env, now = Date.now()): LiveGate {
  const token = env.X_BEARER_TOKEN?.trim()
  if (env.LIVE_CONVERSION !== 'on' || !token) return { ok: false, reason: 'off' }

  const perMinute = num(env.LIVE_PER_IP_PER_MIN, 5)
  if (state.hits.size > 10_000) {
    // Forget addresses with no request in the last minute, so the map can't grow without bound.
    for (const [k, v] of state.hits) if (!v.some((t) => now - t < MINUTE)) state.hits.delete(k)
  }
  const recent = (state.hits.get(ip) ?? []).filter((t) => now - t < MINUTE)
  if (recent.length >= perMinute) {
    state.hits.set(ip, recent)
    return { ok: false, reason: 'rate' }
  }

  const budget = num(env.LIVE_BUDGET_USD, 0)
  // Fail closed: a conversion that could cross the budget doesn't start.
  // Written as !(a <= b) so a NaN anywhere refuses rather than allows.
  if (!(state.spentUsd + state.reservedUsd + CONVERSION_WORST_USD <= budget)) return { ok: false, reason: 'budget' }

  recent.push(now)
  state.hits.set(ip, recent)
  let base: XSource
  try {
    base = xApiSource(token, {
      searchPageSize: SITE_SEARCH_PAGE,
      ...(env.X_API_BASE_URL ? { baseUrl: env.X_API_BASE_URL } : {}),
    })
  } catch {
    // A configuration error (such as a wrong base URL) is not the visitor's to see: treat live as off.
    return { ok: false, reason: 'off' }
  }
  let hit = false
  const metered = async (worst: number, call: () => Promise<RawResponse>): Promise<RawResponse> => {
    // Reserve synchronously, before any await, so concurrent conversions can't all pass the same check.
    if (!(state.spentUsd + state.reservedUsd + worst <= budget)) {
      hit = true
      return { status: 429, body: { title: 'Budget' } }
    }
    state.reservedUsd += worst
    let res: RawResponse = { status: 599, body: null }
    try {
      res = await call()
    } finally {
      state.reservedUsd -= worst
      const billed = res.status === 200 ? billedUsd(res.body) : null
      state.spentUsd += billed !== null && Number.isFinite(billed) ? billed : worst
    }
    return res
  }
  return {
    ok: true,
    budgetHit: () => hit,
    source: {
      label: base.label,
      trust: base.trust,
      lookup: (id) => metered(worstCaseUsd(1), () => base.lookup(id)),
      conversation: (rootId, handle, pageToken) =>
        metered(worstCaseUsd(SITE_SEARCH_PAGE), () => base.conversation(rootId, handle, pageToken)),
    },
  }
}

/** Spend so far on this instance, for the spend report. */
export function liveSpend(): { spentUsd: number; reservedUsd: number } {
  return { spentUsd: state.spentUsd, reservedUsd: state.reservedUsd }
}

/** For tests: reset the in-memory counters. */
export function resetLiveState(): void {
  state.spentUsd = 0
  state.reservedUsd = 0
  state.hits.clear()
}
