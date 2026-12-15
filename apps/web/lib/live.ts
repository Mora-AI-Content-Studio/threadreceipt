// Live conversion guard for the site (ADR 0004). Server only: the key never reaches the browser or the result.
// Imported only by server code (app/actions.ts), never by a client component.
//
//   request ─▶ kill switch (LIVE_CONVERSION !== 'on', or no token)        ─▶ off
//           ─▶ per-IP limit (LIVE_PER_IP_PER_MIN, default 5)              ─▶ rate-limited
//           ─▶ spend budget in USD: when it can't hold a conversion, FxTwitter only (no fallback, ADR 0011)
//           ─▶ fxTwitterSource() first: free, keyless, unmetered (ADR 0010); the token never goes there
//           ─▶ fallback xApiSource(token, search page 25), for threads and posts FxTwitter can't read or confirm,
//              each call metered (lib/metering.ts):
//                reserve its worst-case cost first (refused if it could cross the budget),
//                then settle at the billed cost, or at the worst case if the call failed or can't be read.
//
// Two budgets, chosen by the environment:
// - Shared (KV_REST_API_URL and KV_REST_API_TOKEN set, the Upstash store): LIVE_MONTHLY_BUDGET_USD per calendar month
//   (UTC), held in one Redis counter of integer micro-dollars that every instance, Preview and Production draw on.
//   A reserve is one atomic script (check and add), so concurrent calls on any instance can't pass the same check.
//   Any store error, timeout or unexpected reply refuses the call. A settle that fails leaves the worst case counted.
// - In memory (no store, and not on Vercel): LIVE_BUDGET_USD as a total for this process. Local development and tests
//   only. On Vercel without the store, live is off: an instance-local budget can't hold on a public site.
// Per-IP limits stay in memory: they limit a burst, and no visitor address is written anywhere.
// The outer ceiling is still the X account's prepaid balance with auto-recharge off.
import { fxTwitterSource, worstCaseUsd, type XSource, xApiSource } from 'threadreceipt'
import { meteredSource, type Refusal, type SpendLedger } from './metering'

export type LiveGate =
  | {
      ok: true
      source: XSource
      /** Absent when the budget can't hold a conversion: free reads still run (ADR 0011 point 7). */
      fallback?: XSource
      refusal: () => Refusal | null
      budgetSpent?: true
    }
  | { ok: false; reason: 'off' | 'budget' | 'rate' }

type Env = Record<string, string | undefined>
const MINUTE = 60_000
/** Smaller than the CLI's 100 so one thread search can cost at most worstCaseUsd(25), about $1.28. */
export const SITE_SEARCH_PAGE = 25
/**
 * The gate's pre-check: the linked post, the thread's root and the first search page. Every later call (parent
 * lookups, follow-up pages up to MAX_SEARCH_PAGES) is reserved one by one, so a conversion can't spend past the budget.
 */
export const CONVERSION_WORST_USD = 2 * worstCaseUsd(1) + worstCaseUsd(SITE_SEARCH_PAGE)

type LiveState = { spentUsd: number; reservedUsd: number; hits: Map<string, number[]> }
// One state per process: Next can bundle this module twice (page and /api/mcp), and both must draw on one budget.
const holder = globalThis as typeof globalThis & { __threadreceiptLive?: LiveState }
holder.__threadreceiptLive ??= { spentUsd: 0, reservedUsd: 0, hits: new Map() }
const state = holder.__threadreceiptLive

/**
 * Committed spend (spent plus reserved) in integer micro-dollars, one counter per key, shared by every instance. The
 * gate passes two keys, this month's and today's (UTC), each with its own cap.
 */
export interface SpendStore {
  /** Adds `micros` to every key only if each stays at or under its cap (`caps[i]` for `keys[i]`). True when reserved. */
  reserve(keys: string[], micros: number, caps: number[]): Promise<boolean>
  /** Adds `micros` (negative when a call cost less than its reservation) to every key. */
  adjust(keys: string[], micros: number): Promise<void>
}

export const spendKey = (period: string) => `threadreceipt:spend:${period}`
// Check every key, then add to every key, in one step on the server, so no other reserve can land in between.
const RESERVE_SCRIPT = `local add = tonumber(ARGV[1])
if add == nil then return 0 end
for i, k in ipairs(KEYS) do
  local c = tonumber(redis.call('GET', k) or '0')
  local cap = tonumber(ARGV[i + 1])
  if c == nil or cap == nil or c + add > cap then return 0 end
end
for _, k in ipairs(KEYS) do redis.call('INCRBY', k, add) end
return 1`
const ADJUST_SCRIPT = `local d = tonumber(ARGV[1])
if d == nil then return 0 end
for _, k in ipairs(KEYS) do redis.call('INCRBY', k, d) end
return 1`
export const SPEND_SCRIPTS = { reserve: RESERVE_SCRIPT, adjust: ADJUST_SCRIPT }

/** The Upstash REST store. Every failure throws, and the gate treats a throw as a refusal. */
export function redisSpendStore(
  url: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 2500,
): SpendStore {
  const command = async (body: (string | number)[]): Promise<unknown> => {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`spend store answered ${res.status}`)
    const json = (await res.json()) as { result?: unknown; error?: unknown } | null
    if (!json || typeof json !== 'object' || json.error !== undefined || !('result' in json))
      throw new Error('spend store refused the command')
    return json.result
  }
  return {
    async reserve(keys, micros, caps) {
      const whole = (n: number) => Number.isSafeInteger(n) && n >= 0
      if (!keys.length || keys.length !== caps.length || !whole(micros) || !caps.every(whole)) return false
      return (await command(['EVAL', RESERVE_SCRIPT, keys.length, ...keys, micros, ...caps])) === 1
    },
    async adjust(keys, micros) {
      if (!keys.length || !Number.isSafeInteger(micros) || micros === 0) return
      await command(['EVAL', ADJUST_SCRIPT, keys.length, ...keys, micros])
    },
  }
}

/** The shared store when the Upstash variables are set; null otherwise. */
export function storeFrom(env: Env): SpendStore | null {
  const url = env.KV_REST_API_URL?.trim()
  const token = env.KV_REST_API_TOKEN?.trim()
  return url && token ? redisSpendStore(url, token) : null
}

/** A cap above this is taken for a typo (an extra digit, 5e3) and refuses everything. */
export const MAX_MONTHLY_BUDGET_USD = 50

/** The shared caps: the month's, and a day's (default: the month's) so one visitor can't spend it all in minutes. */
function sharedCaps(env: Env): { monthly: number; daily: number } {
  const raw = num(env.LIVE_MONTHLY_BUDGET_USD, 0)
  const monthly = raw <= MAX_MONTHLY_BUDGET_USD ? raw : 0
  return { monthly, daily: Math.min(monthly, num(env.LIVE_DAILY_BUDGET_USD, monthly)) }
}

/**
 * Whether live conversion can run here at all: the switch and the token, and with the shared store caps that can
 * hold one conversion. On Vercel the store is required. The page uses this so it never promises what the gate refuses.
 */
export function liveConfigured(env: Env = process.env): boolean {
  if (env.LIVE_CONVERSION !== 'on' || !env.X_BEARER_TOKEN?.trim()) return false
  const hasStore = Boolean(env.KV_REST_API_URL?.trim() && env.KV_REST_API_TOKEN?.trim())
  if (!hasStore) return !env.VERCEL
  const { monthly, daily } = sharedCaps(env)
  return CONVERSION_WORST_USD <= Math.min(monthly, daily)
}

const toMicros = (usd: number) => Math.ceil(usd * 1_000_000)

function num(v: string | undefined, fallback: number): number {
  const n = Number(v)
  return v !== undefined && v.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : fallback
}

export function liveGate(
  ip: string,
  env: Env = process.env,
  now = Date.now(),
  store: SpendStore | null = storeFrom(env),
): LiveGate {
  const token = env.X_BEARER_TOKEN?.trim()
  if (env.LIVE_CONVERSION !== 'on' || !token) return { ok: false, reason: 'off' }
  // Fail closed: on Vercel the only budget that holds across instances is the shared store.
  if (!store && env.VERCEL) return { ok: false, reason: 'off' }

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

  const caps = store ? sharedCaps(env) : null
  const budget = caps ? Math.min(caps.monthly, caps.daily) : num(env.LIVE_BUDGET_USD, 0)
  // Fail closed: a conversion that could cross the budget gets no metered fallback, only free FxTwitter reads. With the shared store this checks only that
  // the caps can hold one conversion; each call's atomic reserve below is what enforces them.
  // Written as !(a <= b) so a NaN anywhere refuses rather than allows.
  const committed = store ? 0 : state.spentUsd + state.reservedUsd
  const budgetSpent = !(committed + CONVERSION_WORST_USD <= budget)

  recent.push(now)
  state.hits.set(ip, recent)
  let base: XSource
  let free: XSource
  try {
    base = xApiSource(token, {
      searchPageSize: SITE_SEARCH_PAGE,
      ...(env.X_API_BASE_URL ? { baseUrl: env.X_API_BASE_URL } : {}),
    })
    free = fxTwitterSource(env.FXTWITTER_BASE_URL ? { baseUrl: env.FXTWITTER_BASE_URL } : {})
  } catch {
    // A configuration error (such as a wrong base URL) is not the visitor's to see: treat live as off.
    return { ok: false, reason: 'off' }
  }
  if (budgetSpent) return { ok: true, source: free, refusal: () => null, budgetSpent: true }
  // The month and day are fixed when the conversion starts, so its reserves and settles land on the same counters.
  const day = new Date(now).toISOString().slice(0, 10)
  const ledger =
    store && caps
      ? sharedLedger(store, [spendKey(day.slice(0, 7)), spendKey(day)], [toMicros(caps.monthly), toMicros(caps.daily)])
      : memoryLedger(budget)
  // Only X costs money, so only the fallback is metered; FxTwitter answers first and costs nothing.
  const { source: fallback, refusal } = meteredSource(base, ledger, SITE_SEARCH_PAGE)
  return { ok: true, source: free, fallback, refusal }
}

/** The shared store as a ledger: every reserve and settle lands on this month's and today's counters. */
function sharedLedger(store: SpendStore, keys: string[], capMicros: number[]): SpendLedger {
  return {
    reserve: (usd) => store.reserve(keys, toMicros(usd), capMicros),
    settle: (reservedUsd, actualUsd) => store.adjust(keys, toMicros(actualUsd) - toMicros(reservedUsd)),
  }
}

/** This process's total as a ledger. Reserve checks and adds synchronously, so concurrent conversions can't race. */
function memoryLedger(budget: number): SpendLedger {
  return {
    reserve(usd) {
      if (!(state.spentUsd + state.reservedUsd + usd <= budget)) return false
      state.reservedUsd += usd
      return true
    },
    settle(reservedUsd, actualUsd) {
      state.reservedUsd -= reservedUsd
      state.spentUsd += actualUsd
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
