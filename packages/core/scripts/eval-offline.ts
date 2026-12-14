// Offline eval: runs every fixture through the core, scores it, writes a report, and fails on any regression against
// the committed baseline. Fixtures only: this proves the rules are implemented, not that live results are honest
// (ADR 0006). Usage: node packages/core/scripts/eval-offline.ts [--update-baseline]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ingest, recordedSource, render } from '../src/index.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const fixtures = join(root, 'fixtures')
const NOW = '2026-12-09T00:00:00.000Z'

type Case = {
  id: string
  split: 'dev' | 'heldout'
  covers: string
  url: string
  scope?: 'post' | 'thread'
  trust?: 'fixture' | 'import'
  fallback?: string | null
  recording: string | null
  text?: string
  shapeVerified: boolean
  expect: { status: string; reasons: string[]; items?: string[]; hints?: string[] }
}
const manifest = JSON.parse(readFileSync(join(fixtures, 'manifest.json'), 'utf8')) as { cases: Case[] }

type Row = {
  id: string
  split: 'dev' | 'heldout'
  covers: string
  shapeVerified: boolean
  expected: string
  got: string
  statusOk: boolean
  reasonsOk: boolean
  itemsOk: boolean | null
  gold: boolean | null
  falseComplete: boolean
}
const rows: Row[] = []
const renderMs: number[] = []
for (const c of manifest.cases) {
  const source = c.recording
    ? recordedSource(JSON.parse(readFileSync(join(fixtures, c.recording), 'utf8')), { trust: c.trust ?? 'fixture' })
    : undefined
  const input = c.text !== undefined ? { text: c.text, url: c.url } : { url: c.url }
  // A backup source (ADR 0010): the official API, used when the first source fails or can't confirm a post.
  const fallback = c.fallback
    ? recordedSource(JSON.parse(readFileSync(join(fixtures, c.fallback), 'utf8')), { trust: 'fixture', label: 'x-api' })
    : undefined
  const r = await ingest(input, { source, scope: c.scope ?? 'post', now: NOW, ...(fallback ? { fallback } : {}) })
  const t0 = performance.now()
  const md = render(r, 'markdown')
  render(r, 'json')
  renderMs.push(performance.now() - t0)
  const goldPath = join(fixtures, `gold/${c.id}.md`)
  const gold = existsSync(goldPath) ? readFileSync(goldPath, 'utf8') === md : null
  const reasonsOk = JSON.stringify([...r.reasons].sort()) === JSON.stringify([...c.expect.reasons].sort())
  const itemsOk = c.expect.items ? JSON.stringify(r.items.map((i) => i.id)) === JSON.stringify(c.expect.items) : null
  rows.push({
    id: c.id,
    split: c.split,
    covers: c.covers,
    shapeVerified: c.shapeVerified,
    expected: c.expect.status,
    got: r.status,
    statusOk: r.status === c.expect.status,
    reasonsOk,
    itemsOk,
    gold,
    falseComplete: r.status === 'complete' && c.expect.status !== 'complete',
  })
}

const count = (f: (r: Row) => boolean, set: Row[] = rows) => set.filter(f).length
const markedComplete = count((r) => r.got === 'complete')
const actuallyIncomplete = count((r) => r.expected !== 'complete')
const falseComplete = count((r) => r.falseComplete)
const expectedComplete = count((r) => r.expected === 'complete')
const sorted = [...renderMs].sort((a, b) => a - b)
const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0

const metrics = {
  cases: rows.length,
  heldout: count((r) => r.split === 'heldout'),
  shapeUnverified: count((r) => !r.shapeVerified),
  statusAccuracy: count((r) => r.statusOk),
  reasonAccuracy: count((r) => r.reasonsOk),
  itemsExact: count((r) => r.itemsOk === true),
  itemsChecked: count((r) => r.itemsOk !== null),
  goldExact: count((r) => r.gold === true),
  goldChecked: count((r) => r.gold !== null),
  falseComplete,
  falseCompleteOfMarkedComplete: markedComplete ? `${falseComplete}/${markedComplete}` : 'n/a (none marked complete)',
  falseCompleteOfIncomplete: actuallyIncomplete ? `${falseComplete}/${actuallyIncomplete}` : 'n/a',
  coverage: `${count((r) => r.expected === 'complete' && r.got === 'complete')}/${expectedComplete}`,
  heldoutStatusAccuracy: `${count(
    (r) => r.statusOk,
    rows.filter((r) => r.split === 'heldout'),
  )}/${count((r) => r.split === 'heldout')}`,
}

// Regressions: any drop in an accuracy count, any false complete, any gold mismatch.
const baselinePath = join(root, 'artifacts/evals/baseline.json')
const baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')).metrics : null
const regressions: string[] = []
if (falseComplete > 0) regressions.push(`${falseComplete} false complete(s)`)
if (metrics.goldExact !== metrics.goldChecked) regressions.push('gold Markdown mismatch')
if (baseline) {
  for (const k of ['statusAccuracy', 'reasonAccuracy', 'itemsExact', 'goldExact'] as const) {
    if (metrics[k] < baseline[k]) regressions.push(`${k} dropped from ${baseline[k]} to ${metrics[k]}`)
  }
}

let commit = 'unknown'
try {
  commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
} catch {}
const runAt = new Date().toISOString()
const runId = `${runAt.replace(/[:.]/g, '-')}-${commit}`
const outDir = join(root, 'artifacts/evals', runId)
mkdirSync(outDir, { recursive: true })
const summary = {
  runId,
  runAt,
  commit,
  datasetVersion: 1,
  evidence: 'fixtures only (synthetic, authored); not a measure of live honesty',
  environment: { node: process.version, platform: process.platform },
  renderP95Ms: Number(p95.toFixed(3)),
  metrics,
  regressions,
  rows,
}
writeFileSync(join(outDir, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`)

const md = [
  `# Offline eval ${runId}`,
  '',
  'Fixtures only: synthetic, authored cases. This shows the status rules are implemented. It does not show that live',
  'results are honest (ADR 0006).',
  '',
  `- Cases: ${metrics.cases} (${metrics.heldout} held out; ${metrics.shapeUnverified} with unverified response shapes)`,
  `- Status correct: ${metrics.statusAccuracy}/${metrics.cases}; reasons exact: ${metrics.reasonAccuracy}/${metrics.cases}`,
  `- Held-out status correct: ${metrics.heldoutStatusAccuracy}`,
  `- Items exact: ${metrics.itemsExact}/${metrics.itemsChecked}; gold Markdown exact: ${metrics.goldExact}/${metrics.goldChecked}`,
  `- False complete: ${metrics.falseCompleteOfMarkedComplete} of results marked complete, ${metrics.falseCompleteOfIncomplete} of incomplete cases`,
  `- Coverage (complete when it should be): ${metrics.coverage}`,
  `- Render p95: ${summary.renderP95Ms} ms (${process.platform}, Node ${process.version})`,
  `- Regressions: ${regressions.length ? regressions.join('; ') : 'none'}`,
  '',
  '| Case | Split | Covers | Expected | Got | Reasons | Gold |',
  '|---|---|---|---|---|---|---|',
  ...rows.map(
    (r) =>
      `| ${r.id} | ${r.split} | ${r.covers} | ${r.expected} | ${r.got}${r.statusOk ? '' : ' (wrong)'} | ${r.reasonsOk ? 'ok' : 'wrong'} | ${r.gold === null ? '' : r.gold ? 'ok' : 'wrong'} |`,
  ),
  '',
].join('\n')
writeFileSync(join(outDir, 'summary.md'), md)

if (process.argv.includes('--update-baseline')) {
  writeFileSync(baselinePath, `${JSON.stringify({ runId, commit, metrics }, null, 2)}\n`)
  console.log(`baseline updated: ${baselinePath}`)
}
console.log(md)
console.log(`report: ${join(outDir, 'summary.md')}`)
process.exitCode = regressions.length ? 1 : 0
