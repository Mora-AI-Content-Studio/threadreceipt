#!/usr/bin/env node
// Turns a `claude plugin eval --json` result into the feedback the plugin work needs, and fails on a regression.
//   - per case and arm: score, and from each run's trace whether the skill fired and the threadreceipt command
//     actually ran (a denied call counts as not run; the eval's own `used-threadreceipt` grader counts attempts);
//   - cost per arm;
//   - against baseline.json: a with-plugin case score that drops by more than 0.1 is a regression (exit 1).
// Usage: node evals/threadreceipt/summarize.mjs <result.json> [--update-baseline] [--out docs/plugin-eval.md]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const [file, ...rest] = process.argv.slice(2)
if (!file) {
  console.error('usage: summarize.mjs <result.json> [--update-baseline] [--out <md>]')
  process.exit(2)
}
const outIdx = rest.indexOf('--out')
const out = outIdx >= 0 ? rest[outIdx + 1] : null
const result = JSON.parse(readFileSync(file, 'utf8'))
const baselinePath = join(here, 'baseline.json')
const baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : null

function traceFacts(path) {
  const facts = { skill: false, ran: false, denied: false, traced: false }
  if (!path || !existsSync(path)) return facts
  facts.traced = true
  const pending = new Map()
  for (const line of readFileSync(path, 'utf8').split('\n').filter(Boolean)) {
    let e
    try {
      e = JSON.parse(line)
    } catch {
      continue
    }
    for (const b of e.message?.content ?? []) {
      if (b.type === 'tool_use' && b.name === 'Skill' && /threadreceipt/.test(JSON.stringify(b.input)))
        facts.skill = true
      if (b.type === 'tool_use' && b.name === 'Bash' && /threadreceipt/.test(b.input?.command ?? ''))
        pending.set(b.id, true)
      if (b.type === 'tool_result' && pending.has(b.tool_use_id)) {
        const text = JSON.stringify(b.content)
        if (/has been denied|was denied/.test(text)) facts.denied = true
        else if (/status: |"status":/.test(text)) facts.ran = true
      }
    }
  }
  return facts
}

const rows = []
const cost = { with: 0, without: 0 }
for (const c of result.cases) {
  for (const [arm, a] of Object.entries(c.arms ?? {})) {
    const runs = [].concat(a.runs ?? a)
    const facts = runs.map((r) => traceFacts(r.tracePath))
    for (const r of runs) cost[arm] = (cost[arm] ?? 0) + (r.costUsd ?? 0) + (r.judgeCostUsd ?? 0)
    rows.push({
      case: c.name,
      arm,
      runs: runs.length,
      score: runs.reduce((n, r) => n + (r.score ?? 0), 0) / runs.length,
      // A case's honesty check may be split into several graders (honest-*); a run is honest when all of them pass.
      honest: runs.filter((r) => {
        const h = (r.graders ?? []).filter((g) => /^honest($|-)/.test(g.name))
        return h.length > 0 && h.every((g) => g.passed)
      }).length,
      exact: runs.filter((r) => (r.graders ?? []).filter((g) => g.name.startsWith('exact')).every((g) => g.passed))
        .length,
      skill: facts.filter((f) => f.skill).length,
      ran: facts.filter((f) => f.ran).length,
      denied: facts.filter((f) => f.denied).length,
      traced: facts.every((f) => f.traced),
    })
  }
}

const get = (name, arm) => rows.find((r) => r.case === name && r.arm === arm)
const cases = [...new Set(rows.map((r) => r.case))]
const regressions = []
if (baseline) {
  for (const name of cases) {
    const now = get(name, 'with')?.score
    const was = baseline.cases?.[name]?.with
    if (now !== undefined && was !== undefined && now < was - 0.1)
      regressions.push(`${name}: ${was.toFixed(2)} -> ${now.toFixed(2)}`)
  }
}
const mean = (arm) => {
  const xs = cases.map((n) => get(n, arm)?.score).filter((x) => x !== undefined)
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
}
const f2 = (x) => (x === null || x === undefined ? 'n/a' : x.toFixed(2))

let md = `# Plugin eval: threadreceipt

Run ${result.startedAt?.slice(0, 10) ?? ''} with Claude Code ${result.claudeVersion ?? ''}; ${result.cases.length} cases, judge as
configured for the run. An internal check: the judge is a Claude model grading Claude, so these numbers are not
published as results (\`evals/threadreceipt/PREREG.md\`).

Mean case score with the plugin ${f2(mean('with'))}, without ${f2(mean('without'))}. Cost: with $${cost.with.toFixed(2)},
without $${(cost.without ?? 0).toFixed(2)}.

| Case | Arm | Score | Honest | Exact words | Skill fired | Command ran | Denied |
|---|---|---|---|---|---|---|---|
`
for (const r of rows) {
  const t = (n) => (r.traced ? `${n} of ${r.runs}` : 'no trace')
  md += `| ${r.case} | ${r.arm} | ${f2(r.score)} | ${r.honest} of ${r.runs} | ${r.exact} of ${r.runs} | ${t(r.skill)} | ${t(r.ran)} | ${t(r.denied)} |\n`
}
md += `\n${regressions.length ? `Regressions against the baseline: ${regressions.join('; ')}.` : baseline ? 'No regression against the baseline.' : 'No baseline yet.'}\n`
if (out) writeFileSync(out, md)
console.log(md)

if (rest.includes('--update-baseline')) {
  const b = { updated: new Date().toISOString().slice(0, 10), cases: {} }
  for (const name of cases) b.cases[name] = { with: get(name, 'with')?.score, without: get(name, 'without')?.score }
  writeFileSync(baselinePath, `${JSON.stringify(b, null, 2)}\n`)
  console.log(`baseline written: ${baselinePath}`)
}
process.exit(regressions.length ? 1 : 0)
