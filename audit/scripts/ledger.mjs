// One spend ledger for every script that calls X: audit/spend-ledger.jsonl (git-ignored), one line per call with the
// worst-case estimate and the billed estimate in USD. `pnpm spend` prints the totals.
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const LEDGER = fileURLToPath(new URL('../spend-ledger.jsonl', import.meta.url))

/** Append one call. `billedUsd` is the estimate from what X returned, or the worst case when it can't be read. */
export function record({ script, endpoint, http, worstUsd, billedUsd }) {
  const row = { at: new Date().toISOString(), script, endpoint, http, worstUsd, billedUsd }
  appendFileSync(LEDGER, `${JSON.stringify(row)}\n`)
}

export function totals(since) {
  if (!existsSync(LEDGER)) return { calls: 0, billedUsd: 0, worstUsd: 0 }
  const rows = readFileSync(LEDGER, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l))
    .filter((r) => !since || r.at >= since)
  return {
    calls: rows.length,
    billedUsd: rows.reduce((n, r) => n + (r.billedUsd ?? 0), 0),
    worstUsd: rows.reduce((n, r) => n + (r.worstUsd ?? 0), 0),
  }
}
