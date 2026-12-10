#!/usr/bin/env node

// Capped official X API test, approved by the founder on 2026-12-09 (hard cap $2).
// Questions: (1) does `article` return the body, and in what shape? (2) does note_post return long posts? (3) can
// full-archive search rebuild an older author thread, and what does it cost? (4) are expanded authors billed?
//
// Reads only X_BEARER_TOKEN, never prints it. Writes one JSON line per step to the output file as it goes, so a crash
// or timeout never loses a paid result. Stores shapes, counts and hashes, never post text.
//
// Usage:
//   X_BEARER_TOKEN="$(grep '^X_BEARER_TOKEN=' .env.local | cut -d= -f2-)" \
//     node audit/scripts/xapi-test.mjs audit/scripts/inputs.json audit/xapi-test.jsonl

import { createHash } from 'node:crypto'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
// Build the core first (pnpm build): the test sends exactly the query the tool sends.
import { billedUsd, worstCaseUsd, X_API_QUERY } from '../../packages/core/dist/index.js'
import { record } from './ledger.mjs'

const token = process.env.X_BEARER_TOKEN
// Rehearsal only: XAPI_TEST_BASE may point at a local mock (http://127.0.0.1:<port>); anything else is refused.
const BASE = process.env.XAPI_TEST_BASE ?? 'https://api.x.com'
if (BASE !== 'https://api.x.com' && !/^http:\/\/127\.0\.0\.1:\d+$/.test(BASE)) {
  console.error('XAPI_TEST_BASE must be a local mock (http://127.0.0.1:<port>); nothing was called.')
  process.exit(2)
}
const [inputsPath, outPath] = process.argv.slice(2)
if (!token) {
  console.error('X_BEARER_TOKEN is not set; nothing was called.')
  process.exit(2)
}
if (!inputsPath || !outPath) {
  console.error('usage: xapi-test.mjs <inputs.json> <out.jsonl>')
  process.exit(2)
}

// Conservative estimate: $0.005 per returned post, $0.010 per returned user (audit/primary-sources.md section 1).
// Thread searches use max_results=15 (the CLI uses 100, the site 25): the test threads have 12 and 5 posts, and 15
// keeps the worst case of each search at $0.83, so both fit under the cap with the lookups.
const BUDGET_USD = 2
let estUsd = 0
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
writeFileSync(outPath, '')
const log = (row) => appendFileSync(outPath, `${JSON.stringify({ at: new Date().toISOString(), ...row })}\n`)

// Worst case per call: every post and user the request could return. A call runs only if it can't cross the cap,
// and a call whose cost can't be read (timeout, non-JSON) is charged at its worst case.
const worstCase = (path) => worstCaseUsd(Number(new URLSearchParams(path.split('?')[1] ?? '').get('max_results') ?? 1))

// Every real call goes to the spend ledger; a rehearsal against a local mock does not.
const charge = (path, http, worst, cost) => {
  estUsd += cost
  if (BASE === 'https://api.x.com')
    record({ script: 'xapi-test', endpoint: path.split('?')[0], http, worstUsd: worst, billedUsd: cost })
}

async function call(path) {
  const worst = worstCase(path)
  if (estUsd + worst > BUDGET_USD) return { skipped: 'budget' }
  const started = performance.now()
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'social-ingest-audit/0.1' },
      signal: AbortSignal.timeout(20_000),
      redirect: 'error',
    })
    const body = await res.json().catch(() => null)
    if (body === null) {
      charge(path, res.status, worst, worst)
      return { http: res.status, ms: Math.round(performance.now() - started), body, posts: 0, users: 0 }
    }
    const posts =
      (Array.isArray(body?.data) ? body.data.length : body?.data ? 1 : 0) +
      (body?.includes?.posts?.length ?? body?.includes?.tweets?.length ?? 0)
    const users = body?.includes?.users?.length ?? 0
    charge(path, res.status, worst, billedUsd(body) ?? worst)
    return { http: res.status, ms: Math.round(performance.now() - started), body, posts, users }
  } catch (err) {
    charge(path, 0, worst, worst)
    return { error: String(err?.name ?? err), ms: Math.round(performance.now() - started) }
  }
}

function shape(v, depth = 0) {
  if (v === null || v === undefined) return v
  if (typeof v === 'string') return `string(${v.length})`
  if (typeof v !== 'object') return typeof v
  if (Array.isArray(v)) return depth > 3 ? `array(${v.length})` : { array: v.length, first: shape(v[0], depth + 1) }
  if (depth > 3) return 'object'
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x, depth + 1)]))
}

// Billing check: X documents a usage endpoint for projects. If it answers, compare before and after.
const usageBefore = await call('/2/usage/tweets')
log({ step: 'usage-before', http: usageBefore.http, error: usageBefore.error, shape: shape(usageBefore.body) })

// The tool's own query (packages/core/src/sources.ts), so the results answer what the tool will actually get.
const FIELDS = new URLSearchParams(X_API_QUERY).toString()
// Same query without the author expansion, for the billing comparison on O1.
const FIELDS_NO_AUTHOR = new URLSearchParams({
  ...X_API_QUERY,
  expansions: X_API_QUERY.expansions
    .split(',')
    .filter((e) => e !== 'author_id')
    .join(','),
}).toString()
const inputs = JSON.parse(readFileSync(inputsPath, 'utf8')).filter((i) => !i.url.includes('/i/article/'))

for (const input of inputs) {
  const id = /\/status\/(\d+)/.exec(input.url)?.[1]
  // Two lookups for one post: without and with the author expansion, to see whether the user object changes billing.
  const bare = await call(`/2/tweets/${id}?${FIELDS}`)
  const d = bare.body?.data
  log({
    step: 'lookup',
    id: input.id,
    kind: input.kind,
    http: bare.http,
    ms: bare.ms,
    error: bare.error,
    skipped: bare.skipped,
    apiErrors: bare.body?.errors?.map((e) => ({ title: e.title, type: e.type })),
    textChars: d?.text?.length,
    notePostChars: d?.note_post?.text?.length ?? d?.note_tweet?.text?.length,
    authorIdPresent: Boolean(d?.author_id),
    // Which keys come back, to settle the 9 unverified fixture shapes (no text stored).
    dataKeys: d ? Object.keys(d).sort() : undefined,
    includesKeys: bare.body?.includes ? Object.keys(bare.body.includes).sort() : undefined,
    usersReturned: bare.users,
    articleTitleShape: shape(d?.article_title),
    attachmentKeys: d?.attachments ? Object.keys(d.attachments).sort() : undefined,
    // Is text HTML-escaped by the API? Counts only, no text stored.
    htmlEntities: typeof d?.text === 'string' ? (d.text.match(/&(amp|lt|gt);/g) ?? []).length : undefined,
    // Do url entity ranges (code points) hold their short link? If not, the tool skips expansion.
    entityRangesMatch: (d?.entities?.urls ?? []).map(
      (u) =>
        Array.from(d.text ?? '')
          .slice(u.start, u.end)
          .join('') === u.url,
    ),
    referencedPosts: d?.referenced_posts?.map((r) => r.type),
    articleShape: shape(d?.article),
    articleTextHash: typeof d?.article?.plain_text === 'string' ? sha(d.article.plain_text) : undefined,
    estUsd,
  })
  if (input.id === 'O1') {
    const noUser = await call(`/2/tweets/${id}?${FIELDS_NO_AUTHOR}`)
    log({
      step: 'lookup-without-author',
      id: input.id,
      http: noUser.http,
      users: noUser.users,
      authorIdPresent: Boolean(noUser.body?.data?.author_id),
      estUsd,
    })
  }
  const handle = /x\.com\/([A-Za-z0-9_]{1,15})\/status\//.exec(input.url)?.[1]
  if (input.kind === 'thread' && d?.conversation_id && handle) {
    const q = encodeURIComponent(`conversation_id:${d.conversation_id} from:${handle}`)
    const t = await call(`/2/tweets/search/all?query=${q}&max_results=15&${FIELDS}`)
    log({
      step: 'thread-search-all',
      id: input.id,
      http: t.http,
      error: t.error,
      skipped: t.skipped,
      returned: Array.isArray(t.body?.data) ? t.body.data.length : 0,
      selfReplyKeys: Array.isArray(t.body?.data) ? Object.keys(t.body.data[0] ?? {}).sort() : undefined,
      nextToken: Boolean(t.body?.meta?.next_token),
      apiErrors: t.body?.errors?.map((e) => e.title),
      estUsd,
    })
  }
}

const usageAfter = await call('/2/usage/tweets')
log({ step: 'usage-after', http: usageAfter.http, error: usageAfter.error, shape: shape(usageAfter.body), estUsd })
process.stderr.write(`done; estimated spend $${estUsd.toFixed(3)} (cap $${BUDGET_USD}); see ${outPath}\n`)
