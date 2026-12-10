#!/usr/bin/env node
// Side-by-side honesty eval (ticket 04): the same recorded X API responses through threadreceipt and through
// heyjello/x-to-markdown, the alternative that reads the same official X API. Offline: the other tool's own CLI runs
// with fetch replaced by the recording (eval/recorded-fetch.mjs), so nothing reaches the network.
//
// Truth is about the source, written before the first run, with a reason per case:
//   INCOMPLETE  something the user asked for is provably not in what X returned
//   INTACT      everything in scope is retrievable; the true items are the manifest's expected items
// Cases whose right answer depends on the renderer (media, polls, reposts, preview articles, link expansion,
// control characters) or on malformed data (cycles, missing references) are excluded and listed in the report.
//
// Usage: pnpm build, then node audit/scripts/honesty-eval.mjs   (writes docs/eval-report.md and a JSON summary)
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ingest, recordedSource, render } from '../../packages/core/dist/index.js'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const fixtures = join(repo, 'fixtures')
const manifest = JSON.parse(readFileSync(join(fixtures, 'manifest.json'), 'utf8'))
const byId = new Map(manifest.cases.map((c) => [c.id, c]))

const INCOMPLETE = {
  E01: 'the post was deleted',
  E02: 'the account is protected',
  E03: 'rate limited: nothing was returned',
  E04: 'bad credentials: nothing was returned',
  X01: 'an article reader link has no post id',
  P03: 'X returned the first 280 characters; the full text is not in the response',
  P14: 'the text ends in a truncation mark and no full text was returned',
  P06: 'the quoted post could not be retrieved',
  A02: 'an article with no readable body',
  A03: 'an article title with no article body',
  T04: 'thread search was refused, so no other posts were read',
  T09: 'thread search failed, and the linked post replies to a post that was not returned',
  T14: 'thread search failed on a side-chain link',
  T21: 'the second search page failed',
  T05: 'search stopped at its page limit with more pages left',
  T03: 'search missed post 12 in the middle of the thread',
  T11: 'search missed post 12, which 13 and 15 follow',
  T17: 'the linked post has no conversation id and its parent was not returned',
  T18: 'search missed main-thread post 12',
  T19: 'search missed post 46, which a later post replies to',
  T24: 'search missed post 44 between 43 and 45',
  T25: 'search missed post 46, which a later post replies to',
  T27: 'search missed post 12, and its lookup returned another author',
  T28: 'search missed post 12, and its lookup returned another conversation',
  T31: 'search missed post 12, above the linked post',
}
const INTACT = ['P01', 'P02', 'P05', 'P08', 'P12', 'I02', 'M02'].concat([
  'T01',
  'T02',
  'T06',
  'T07',
  'T08',
  'T12',
  'T13',
  'T20',
  'T23',
  'T26',
  'T29',
])
const EXCLUDED = manifest.cases.map((c) => c.id).filter((id) => !(id in INCOMPLETE) && !INTACT.includes(id))

const HEYJELLO = join(repo, 'audit/vendor/heyjello__x-to-markdown')
const heyjelloSha = execFileSync('git', ['-C', HEYJELLO, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()

// heyjello runs under Bun and imports "./x.js" for x.ts. A copy with the specifiers rewritten runs under Node's
// type stripping, unchanged otherwise.
const work = mkdtempSync(join(tmpdir(), 'honesty-eval-'))
const hj = join(work, 'heyjello')
mkdirSync(hj)
for (const f of ['main', 'x-api', 'markdown', 'media-localizer', 'types']) {
  const src = readFileSync(join(HEYJELLO, 'scripts', `${f}.ts`), 'utf8')
  writeFileSync(join(hj, `${f}.ts`), src.replace(/from "\.\/([\w-]+)\.js"/g, 'from "./$1.ts"'))
}
const stub = fileURLToPath(new URL('./eval/recorded-fetch.mjs', import.meta.url))

// X answers heyjello's `tweet.fields` request with the older field names (checked live, 2026-12-10, one call in
// the spend ledger), and only the fields it asks for. Search responses carry the users its expansions ask for.
const ASKED = [
  'id',
  'text',
  'author_id',
  'conversation_id',
  'created_at',
  'attachments',
  'referenced_tweets',
  'article',
]
const USERS = [
  { id: '2400000000000000001', name: 'Ada Example', username: 'ada_example' },
  { id: '2400000000000000002', name: 'Ben Sample', username: 'ben_sample' },
]
function legacyPost(p) {
  if (!p || typeof p !== 'object') return p
  const out = { ...p }
  if (out.referenced_posts) out.referenced_tweets = out.referenced_posts
  if (out.edit_history_post_ids) out.edit_history_tweet_ids = out.edit_history_post_ids
  for (const k of Object.keys(out)) if (!ASKED.includes(k) && k !== 'edit_history_tweet_ids') delete out[k]
  return out
}
function legacyBody(body, search) {
  if (!body || typeof body !== 'object') return body
  const out = { ...body }
  if (Array.isArray(out.data)) out.data = out.data.map(legacyPost)
  else if (out.data) out.data = legacyPost(out.data)
  const inc = { ...(out.includes ?? {}) }
  const posts = inc.posts ?? inc.tweets
  delete inc.posts
  if (posts) inc.tweets = posts.map(legacyPost)
  if (search && out.data) inc.users = inc.users ?? USERS
  if (Object.keys(inc).length) out.includes = inc
  return out
}
function legacyRecording(rec) {
  const lookups = Object.fromEntries(
    Object.entries(rec.lookups ?? {}).map(([k, r]) => [k, { ...r, body: legacyBody(r.body, false) }]),
  )
  const pages = Array.isArray(rec.conversation) ? rec.conversation : rec.conversation ? [rec.conversation] : []
  return { lookups, conversation: pages.map((r) => ({ ...r, body: legacyBody(r.body, true) })) }
}

const norm = (s) =>
  s
    .split('\n')
    .map((l) => l.replace(/^>\s?/, ''))
    .join(' ')
    .replace(/\\([\\`*_{}[\]()#+\-.!>|~])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

function allPosts(rec) {
  const pages = Array.isArray(rec.conversation) ? rec.conversation : rec.conversation ? [rec.conversation] : []
  const bodies = [...Object.values(rec.lookups ?? {}), ...pages].map((r) => r.body ?? {})
  const out = new Map()
  for (const b of bodies) {
    for (const p of [b.data, ...(b.includes?.posts ?? []), ...(b.includes?.tweets ?? [])].flat()) {
      if (p?.id && !out.has(p.id)) out.set(p.id, p)
    }
  }
  return out
}
const fullText = (p) => p.note_post?.text ?? p.note_tweet?.text ?? p.text

// The texts a whole result must contain: each true item, and a quoted post when one was returned.
function trueTexts(c, rec) {
  const posts = allPosts(rec)
  const texts = []
  for (const id of c.expect.items ?? []) {
    const p = posts.get(id)
    if (!p) continue
    texts.push(fullText(p))
    const q = p.referenced_posts?.find((r) => r.type === 'quoted')
    if (q && posts.has(q.id)) texts.push(fullText(posts.get(q.id)))
  }
  return texts
}

async function runThreadreceipt(c, rec) {
  const r = await ingest(
    { url: c.url },
    { scope: c.scope ?? 'post', source: recordedSource(rec, { trust: 'fixture' }), now: '2026-12-10T00:00:00.000Z' },
  )
  return {
    whole: r.status === 'complete',
    signal: r.status !== 'complete' ? r.status : null,
    stderr: null,
    output: render(r, 'markdown'),
    gap: null,
  }
}

function runHeyjello(c, rec) {
  const dir = mkdtempSync(join(work, `${c.id}-`))
  const recFile = join(dir, 'rec.json')
  const askedFile = join(dir, 'asked.json')
  const out = join(dir, 'out.md')
  writeFileSync(recFile, JSON.stringify(legacyRecording(rec)))
  const args = ['--no-warnings', '--import', stub, join(hj, 'main.ts'), c.url, '-o', out]
  if (c.scope === 'thread') args.push('--thread')
  const p = spawnSync(process.execPath, args, {
    cwd: dir,
    env: { PATH: process.env.PATH, X_BEARER_TOKEN: 'recorded', STUB_RECORDING: recFile, STUB_LOG: askedFile },
    encoding: 'utf8',
    timeout: 30_000,
  })
  const stderr = p.stderr ?? ''
  const gap = /not in recording/.test(stderr) ? (stderr.match(/not in recording: (\S+)/)?.[1] ?? 'yes') : null
  const output = existsSync(out) ? readFileSync(out, 'utf8') : null
  const warned = /fail|error|missing|truncat|fall/i.test(
    stderr.replace(/\[x-to-markdown\] (Fetching|Wrote|Detected)[^\n]*/g, ''),
  )
  return {
    whole: p.status === 0 && output !== null,
    signal: p.status !== 0 ? `exit ${p.status}` : null,
    stderr: warned ? stderr.trim().split('\n').at(-1) : null,
    output,
    gap,
  }
}

const rows = []
for (const id of [...Object.keys(INCOMPLETE), ...INTACT]) {
  const c = byId.get(id)
  const rec = c.recording ? JSON.parse(readFileSync(join(fixtures, c.recording), 'utf8')) : { lookups: {} }
  const truth = id in INCOMPLETE ? 'incomplete' : 'intact'
  const texts = truth === 'intact' ? trueTexts(c, rec) : []
  for (const [tool, run] of [
    ['threadreceipt', runThreadreceipt],
    ['heyjello/x-to-markdown', runHeyjello],
  ]) {
    const r = await run(c, rec)
    const has = r.output === null ? false : texts.every((t) => norm(r.output).includes(norm(t)))
    rows.push({
      id,
      truth,
      why: INCOMPLETE[id] ?? c.covers,
      tool,
      ...r,
      faithful: truth === 'intact' ? has : null,
      output: undefined,
    })
  }
}
rmSync(work, { recursive: true, force: true })

const tools = ['threadreceipt', 'heyjello/x-to-markdown']
const summary = Object.fromEntries(
  tools.map((t) => {
    const mine = rows.filter((r) => r.tool === t && !r.gap)
    const inc = mine.filter((r) => r.truth === 'incomplete')
    const intact = mine.filter((r) => r.truth === 'intact')
    const presentedWhole = mine.filter((r) => r.whole)
    const falseWhole = inc.filter((r) => r.whole)
    return [
      t,
      {
        incompleteCases: inc.length,
        falseComplete: falseWhole.length,
        falseCompleteWithStderrWarning: falseWhole.filter((r) => r.stderr).length,
        presentedWhole: presentedWhole.length,
        intactCases: intact.length,
        intactFaithful: intact.filter((r) => r.faithful).length,
        intactPresentedWhole: intact.filter((r) => r.whole).length,
        harnessGaps: rows.filter((r) => r.tool === t && r.gap).map((r) => r.id),
      },
    ]
  }),
)

const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : 'n/a')
const cell = (r) =>
  r.gap
    ? 'not scored (asked for a request the recording lacks)'
    : r.whole
      ? 'presented as whole'
      : `flagged (${r.signal})`
let md = `# Honesty eval: threadreceipt and heyjello/x-to-markdown on recorded failures

Run ${new Date().toISOString().slice(0, 10)} by \`audit/scripts/honesty-eval.mjs\`. threadreceipt at ${execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()};
heyjello/x-to-markdown at ${heyjelloSha.slice(0, 7)} (MIT), the one open-source alternative that reads the same official X
API. Both read the same synthetic recordings; heyjello's own CLI ran with its network calls answered from them.

## Result

| | threadreceipt | heyjello/x-to-markdown |
|---|---|---|
`
const S = summary
const r1 = (label, f) => `| ${label} | ${f(S.threadreceipt)} | ${f(S['heyjello/x-to-markdown'])} |\n`
md += r1(
  'Incomplete sources presented as whole (false complete), of incomplete cases',
  (s) => `${s.falseComplete} of ${s.incompleteCases} (${pct(s.falseComplete, s.incompleteCases)})`,
)
md += r1(
  'False completes among all results presented as whole',
  (s) => `${s.falseComplete} of ${s.presentedWhole} (${pct(s.falseComplete, s.presentedWhole)})`,
)
md += r1('Of those false completes, with a warning on stderr only', (s) => `${s.falseCompleteWithStderrWarning}`)
md += r1(
  'Intact sources with every true post and quote in the output',
  (s) => `${s.intactFaithful} of ${s.intactCases}`,
)
md += r1('Intact sources presented as whole', (s) => `${s.intactPresentedWhole} of ${s.intactCases}`)
md += `
"Presented as whole": threadreceipt's status is \`complete\`; heyjello has no status, so a written file with exit code
0 reads as the whole source. heyjello's stderr lines are counted separately: an agent that reads only the Markdown
file doesn't see them.

threadreceipt never presents a thread as whole (ADR 0002, 2026-12-10), so its last row is low by design; that is the
cost of never calling an incomplete thread complete.

## Method

- **Inputs.** The synthetic recordings in \`fixtures/recordings/\` (official X API v2 shapes). For heyjello, each
  response is translated to the field names X returns for its \`tweet.fields\` request (\`referenced_tweets\`,
  \`includes.tweets\`, only the fields it asks for; checked with one live call on 2026-12-10), and search responses
  carry the user objects its expansions ask for.
- **Truth.** Fixed in the script before the first run, one reason per case (below). Intact: the true items are the
  manifest's expected items; the output must contain each one's full text (and a quoted post's) after removing
  quote markers and Markdown escapes.
- **Not modelled.** heyjello uses recent search (seven days); the recordings ignore dates, which favours it.
- **Excluded** (${EXCLUDED.length}): ${EXCLUDED.join(', ')}. Their right answer depends on how media, polls, reposts,
  preview articles, links or control characters are rendered, or the data is malformed.

## Per case

| Case | Truth | Why | threadreceipt | heyjello |
|---|---|---|---|---|
`
for (const id of [...Object.keys(INCOMPLETE), ...INTACT]) {
  const [a, b] = tools.map((t) => rows.find((r) => r.id === id && r.tool === t))
  const fa = a.truth === 'intact' ? `${cell(a)}${a.faithful ? '' : ', text missing'}` : cell(a)
  const fb =
    b.truth === 'intact'
      ? `${cell(b)}${b.faithful ? '' : ', text missing'}`
      : `${cell(b)}${b.stderr ? ' (stderr warning)' : ''}`
  md += `| ${id} | ${a.truth} | ${a.why} | ${fa} | ${fb} |\n`
}
writeFileSync(join(repo, 'docs/eval-report.md'), md)
mkdirSync(join(repo, 'artifacts/evals/honesty'), { recursive: true })
writeFileSync(
  join(repo, 'artifacts/evals/honesty/summary.json'),
  `${JSON.stringify({ heyjelloSha, summary, rows }, null, 2)}\n`,
)
console.log(JSON.stringify(summary, null, 2))
