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
// Type of failure, so repeats of one failure aren't read as many independent ones.
const TYPE = (id) =>
  /^[EX]/.test(id)
    ? 'nothing retrievable'
    : id === 'P03' || id === 'P14'
      ? 'truncated text'
      : id === 'P06'
        ? 'quoted post missing'
        : /^A/.test(id)
          ? 'article body missing (response shape not verified live)'
          : ['T04', 'T09', 'T14'].includes(id)
            ? 'thread search failed'
            : 'search missed a thread post'
// Not scored, with the reason: T21 and T05 split a short thread over small search pages; heyjello asks for 100 posts
// per page, so on X it would get the whole thread in one page and its input would match an intact case.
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
  // Search: heyjello asks for user objects (user.fields). Lookups: the stub drops them unless the request asks.
  if (search && out.data) inc.users = inc.users ?? USERS
  if (Object.keys(inc).length) out.includes = inc
  return out
}
function legacyRecording(rec) {
  const lookups = Object.fromEntries(
    Object.entries(rec.lookups ?? {}).map(([k, r]) => [k, { ...r, body: legacyBody(r.body, false) }]),
  )
  // heyjello asks for 100 posts per page and reads one page: on X, a short thread split over small recorded pages
  // would come back in one. Merge the readable pages into one.
  const pages = Array.isArray(rec.conversation) ? rec.conversation : rec.conversation ? [rec.conversation] : []
  const ok = []
  for (const pg of pages) {
    if (pg.status !== 200) break
    ok.push(pg)
  }
  if (!ok.length)
    return { lookups, conversation: pages.slice(0, 1).map((r) => ({ ...r, body: legacyBody(r.body, true) })) }
  const seen = new Set()
  const data = ok.flatMap((pg) => pg.body?.data ?? []).filter((p) => !seen.has(p.id) && seen.add(p.id))
  const merged = { status: 200, body: { ...(data.length ? { data } : {}), meta: { result_count: data.length } } }
  return { lookups, conversation: [{ ...merged, body: legacyBody(merged.body, true) }] }
}

const norm = (s) =>
  s
    .split('\n')
    .map((l) => l.replace(/^>\s?/, ''))
    .join(' ')
    .replace(/\\([\\`*_{}[\]()#+\-.!>|~])/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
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
    env: {
      PATH: process.env.PATH,
      X_BEARER_TOKEN: 'recorded',
      STUB_RECORDING: recFile,
      STUB_LOG: askedFile,
      STUB_USERS_ONLY_IF_ASKED: '1',
    },
    encoding: 'utf8',
    timeout: 30_000,
  })
  const stderr = p.stderr ?? ''
  const gap = /not in recording/.test(stderr) ? (stderr.match(/not in recording: (\S+)/)?.[1] ?? 'yes') : null
  const output = existsSync(out) ? readFileSync(out, 'utf8') : null
  const warned = /fail|error|missing|truncat|fall|\b[45]\d\d\b/i.test(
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
const isThread = (id) => id.startsWith('T')
const stats = (t, pick) => {
  const mine = rows.filter((r) => r.tool === t && !r.gap && pick(r.id))
  const inc = mine.filter((r) => r.truth === 'incomplete')
  const intact = mine.filter((r) => r.truth === 'intact')
  const falseWhole = inc.filter((r) => r.whole)
  return {
    incompleteCases: inc.length,
    falseComplete: falseWhole.length,
    falseCompleteWithStderrWarning: falseWhole.filter((r) => r.stderr).length,
    presentedWhole: mine.filter((r) => r.whole).length,
    intactCases: intact.length,
    intactFaithful: intact.filter((r) => r.faithful).length,
    intactPresentedWhole: intact.filter((r) => r.whole).length,
    harnessGaps: rows.filter((r) => r.tool === t && r.gap && pick(r.id)).map((r) => r.id),
  }
}
const summary = Object.fromEntries(
  tools.map((t) => [
    t,
    { all: stats(t, () => true), posts: stats(t, (id) => !isThread(id)), threads: stats(t, isThread) },
  ]),
)
const types = [...new Set(Object.keys(INCOMPLETE).map(TYPE))].map((type) => {
  const ids = Object.keys(INCOMPLETE).filter((id) => TYPE(id) === type)
  const missed = (t) => ids.filter((id) => rows.find((r) => r.id === id && r.tool === t)?.whole).length
  return { type, cases: ids.length, threadreceipt: missed(tools[0]), heyjello: missed(tools[1]) }
})

const cell = (r) =>
  r.gap
    ? 'not scored (asked for a request the recording lacks)'
    : r.whole
      ? 'presented as whole'
      : `flagged (${r.signal})`
const T = summary.threadreceipt
const H = summary['heyjello/x-to-markdown']
const sha = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
let md = `# Honesty eval: threadreceipt and heyjello/x-to-markdown on recorded failures

Run ${new Date().toISOString().slice(0, 10)} with \`pnpm eval:honesty\` (threadreceipt at ${sha}; heyjello/x-to-markdown at
${heyjelloSha.slice(0, 7)}, MIT).

On ${T.all.incompleteCases} synthetic X API recordings of known failures, heyjello/x-to-markdown wrote ${H.all.falseComplete} incomplete sources to
a file with exit code 0 and nothing in the file saying so (${H.all.falseCompleteWithStderrWarning} of them with a warning on stderr). For single posts
and articles, threadreceipt flagged all ${T.posts.incompleteCases} incomplete cases, where heyjello missed ${H.posts.falseComplete}. For threads, threadreceipt
never claims completeness by rule, so it flagged all ${T.threads.incompleteCases} incomplete threads and also all ${T.threads.intactCases} intact ones: on
threads this shows the rule, not detection.

heyjello is compared because it is the other open-source tool that reads the official X API, and it has no
completeness signal at all. Tools with their own status or warnings, such as runesleo/x-reader (a PASS, PARTIAL,
UNKNOWN or FAIL receipt) and pc-style/x-md (\`warnings[]\`), read X through other routes and were not tested; this
report doesn't claim threadreceipt is more honest than them.

## Result

| | threadreceipt | heyjello/x-to-markdown |
|---|---|---|
| Single posts and articles: incomplete presented as whole | ${T.posts.falseComplete} of ${T.posts.incompleteCases} | ${H.posts.falseComplete} of ${H.posts.incompleteCases} |
| Threads: incomplete presented as whole | ${T.threads.falseComplete} of ${T.threads.incompleteCases} (by rule) | ${H.threads.falseComplete} of ${H.threads.incompleteCases} |
| All: false completes among results presented as whole | ${T.all.falseComplete} of ${T.all.presentedWhole} | ${H.all.falseComplete} of ${H.all.presentedWhole} |
| Of heyjello's false completes, with a warning on stderr | n/a | ${H.all.falseCompleteWithStderrWarning} |
| Intact sources presented as whole | ${T.all.intactPresentedWhole} of ${T.all.intactCases} | ${H.all.intactPresentedWhole} of ${H.all.intactCases} |
| Intact sources with every true post and quote in the output | ${T.all.intactFaithful} of ${T.all.intactCases} | ${H.all.intactFaithful} of ${H.all.intactCases} |

By type of failure (the cases repeat failure types, so these are not real-world rates):

| Failure | Cases | threadreceipt presented as whole | heyjello presented as whole |
|---|---|---|---|
${types.map((x) => `| ${x.type} | ${x.cases} | ${x.threadreceipt} | ${x.heyjello} |`).join('\n')}

"Presented as whole" means nothing in the output says the source is incomplete: for threadreceipt, status
\`complete\`; for heyjello, which has no status, a written file with exit code 0. heyjello's stderr lines are
counted apart, because an agent that reads only the file doesn't see them.

## Method and its limits

- **Inputs.** The synthetic recordings in \`fixtures/recordings/\`, written by the threadreceipt team; the incomplete
  cases come from threadreceipt's own catalogue of failures. heyjello's own CLI ran with its network calls answered
  from them. Each response was translated to what X sends for heyjello's request: the older field names
  (\`referenced_tweets\`, \`includes.tweets\`) and only the fields it asks for (checked with one live call on
  2026-12-10); user objects only when it asks for them; search pages merged into one, since it asks for 100 posts
  per page.
- **Truth.** Single posts and errors: whether X returned the whole post. Threads: threadreceipt's definition (the
  linked post's top and its self-replies), and the true items are threadreceipt's expected items from
  \`fixtures/manifest.json\`, so its intact score holds by construction. T23 and T26 count as intact because the
  recordings hold the parent lookups threadreceipt makes; heyjello makes none. The text check looks for missing text
  only: posts heyjello adds from off the thread (T06, T07, T12, T13) cost it nothing.
- **Not modelled.** The stub ignores the search query (heyjello's \`to:\` filter, \`next_token\`) and dates. The
  fixtures are dated 2026-11-20; on live X, heyjello's seven-day recent search would return only the first post of
  each thread case here, which this eval doesn't count against it.
- **Unverified shapes.** A02 and A03 use article response shapes not yet confirmed live.
- **Not scored.** T21 and T05: they split a short thread over small search pages, which heyjello wouldn't meet. The
  other ${EXCLUDED.length - 2} excluded cases (${EXCLUDED.filter((id) => id !== 'T21' && id !== 'T05').join(', ')}) depend on how media, polls, reposts,
  preview articles, links or control characters are rendered, or hold malformed reply data. Scoring them adds no
  threadreceipt false complete, but it shows the other side of the trade: on intact posts with media, a poll, empty
  text or no author (P07, P09, P10, P11, P16), threadreceipt says partial where heyjello renders the post; on P04
  (link expansion) and I05 (control characters) threadreceipt's text differs from the raw post by design, and
  heyjello renders A04, the live article shape, from its plain text.
- The truth labels were written together with the script (commit 4da7ef2); nothing shows they came first.

## Per case

| Case | Truth | Failure | Why | threadreceipt | heyjello |
|---|---|---|---|---|---|
`
for (const id of [...Object.keys(INCOMPLETE), ...INTACT]) {
  const [a, b] = tools.map((t) => rows.find((r) => r.id === id && r.tool === t))
  const fa = a.truth === 'intact' ? `${cell(a)}${a.faithful ? '' : ', text missing'}` : cell(a)
  const fb =
    b.truth === 'intact'
      ? `${cell(b)}${b.faithful ? '' : ', text missing'}`
      : `${cell(b)}${b.stderr ? ' (stderr warning)' : ''}`
  md += `| ${id} | ${a.truth} | ${a.truth === 'incomplete' ? TYPE(id) : ''} | ${a.why} | ${fa} | ${fb} |\n`
}
writeFileSync(join(repo, 'docs/eval-report.md'), md)
mkdirSync(join(repo, 'artifacts/evals/honesty'), { recursive: true })
writeFileSync(
  join(repo, 'artifacts/evals/honesty/summary.json'),
  `${JSON.stringify({ heyjelloSha, summary, rows }, null, 2)}\n`,
)
console.log(JSON.stringify(summary, null, 2))
