// Live conversion guard for the site (ADR 0004). Server only: the key never reaches the browser or the result.
//
//   request ─▶ kill switch (LIVE_CONVERSION !== 'on') ─▶ off
//           ─▶ per-IP limit (LIVE_PER_IP_PER_MIN)      ─▶ rate-limited
//           ─▶ daily request budget (LIVE_DAILY_REQUESTS) ─▶ budget-used
//           ─▶ xApiSource(token), counting each request it makes
//
// Counters live in this server instance's memory, so they are soft limits. The hard ceiling is the X account's
// prepaid balance with auto-recharge off, and preview deploys sit behind Vercel's deployment protection.
// Imported only by the server action (app/actions.ts), never by a client component.
import { type RawResponse, type XSource, xApiSource } from 'threadreceipt'

export type LiveGate = { ok: true; source: XSource } | { ok: false; reason: 'off' | 'budget' | 'rate' }

type Env = Record<string, string | undefined>
const MINUTE = 60_000

const state = { day: '', used: 0, hits: new Map<string, number[]>() }

function num(v: string | undefined, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

/** Max requests one conversion can make (post lookup, root lookup, one search page). */
export const MAX_REQUESTS_PER_CONVERSION = 3

export function liveGate(ip: string, env: Env = process.env, now = Date.now()): LiveGate {
  const token = env.X_BEARER_TOKEN?.trim()
  if (env.LIVE_CONVERSION !== 'on' || !token) return { ok: false, reason: 'off' }

  const perMinute = num(env.LIVE_PER_IP_PER_MIN, 5)
  const recent = (state.hits.get(ip) ?? []).filter((t) => now - t < MINUTE)
  if (recent.length >= perMinute) {
    state.hits.set(ip, recent)
    return { ok: false, reason: 'rate' }
  }

  const day = new Date(now).toISOString().slice(0, 10)
  if (state.day !== day) {
    state.day = day
    state.used = 0
  }
  const daily = num(env.LIVE_DAILY_REQUESTS, 300)
  // Fail closed before the call: a conversion that could cross the budget doesn't start.
  if (state.used + MAX_REQUESTS_PER_CONVERSION > daily) return { ok: false, reason: 'budget' }

  recent.push(now)
  state.hits.set(ip, recent)
  const base = xApiSource(token, env.X_API_BASE_URL ? { baseUrl: env.X_API_BASE_URL } : {})
  const counted = async (call: () => Promise<RawResponse>) => {
    state.used++
    return call()
  }
  return {
    ok: true,
    source: {
      label: base.label,
      trust: base.trust,
      lookup: (id) => counted(() => base.lookup(id)),
      conversation: (rootId, handle) => counted(() => base.conversation(rootId, handle)),
    },
  }
}

/** For tests: reset the in-memory counters. */
export function resetLiveState(): void {
  state.day = ''
  state.used = 0
  state.hits.clear()
}
