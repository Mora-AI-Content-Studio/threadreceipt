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

const token = process.env.X_BEARER_TOKEN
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
const BUDGET_USD = 2
let estUsd = 0
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
writeFileSync(outPath, '')
const log = (row) => appendFileSync(outPath, `${JSON.stringify({ at: new Date().toISOString(), ...row })}\n`)

async function call(path) {
  if (estUsd >= BUDGET_USD - 0.25) return { skipped: 'budget' }
  const started = performance.now()
  try {
    const res = await fetch(`https://api.x.com${path}`, {
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'social-ingest-audit/0.1' },
      signal: AbortSignal.timeout(20_000),
    })
    const body = await res.json().catch(() => null)
    const posts =
      (Array.isArray(body?.data) ? body.data.length : body?.data ? 1 : 0) +
      (body?.includes?.posts?.length ?? body?.includes?.tweets?.length ?? 0)
    const users = body?.includes?.users?.length ?? 0
    estUsd += posts * 0.005 + users * 0.01
    return { http: res.status, ms: Math.round(performance.now() - started), body, posts, users }
  } catch (err) {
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

// Names from X OpenAPI 2.175 (fixtures/schema/x-api-subset.json): post.fields, note_post, referenced_posts,
// includes.posts. The older tweet.fields / note_tweet names may still work; the test records what the API accepts.
const FIELDS =
  'post.fields=article,article_title,note_post,conversation_id,created_at,entities,attachments,display_text_range' +
  '&expansions=referenced_posts,in_reply_to_user_id'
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
    referencedPosts: d?.referenced_posts?.map((r) => r.type),
    articleShape: shape(d?.article),
    articleTextHash: typeof d?.article?.plain_text === 'string' ? sha(d.article.plain_text) : undefined,
    estUsd,
  })
  if (input.id === 'O1') {
    const withUser = await call(`/2/tweets/${id}?${FIELDS},author_id`)
    log({ step: 'lookup-with-author', id: input.id, http: withUser.http, users: withUser.users, estUsd })
  }
  const handle = /x\.com\/([A-Za-z0-9_]{1,15})\/status\//.exec(input.url)?.[1]
  if (input.kind === 'thread' && d?.conversation_id && handle) {
    const q = encodeURIComponent(`conversation_id:${d.conversation_id} from:${handle}`)
    const t = await call(
      `/2/tweets/search/all?query=${q}&max_results=100&post.fields=conversation_id,created_at&expansions=referenced_posts`,
    )
    log({
      step: 'thread-search-all',
      id: input.id,
      http: t.http,
      error: t.error,
      skipped: t.skipped,
      returned: Array.isArray(t.body?.data) ? t.body.data.length : 0,
      nextToken: Boolean(t.body?.meta?.next_token),
      apiErrors: t.body?.errors?.map((e) => e.title),
      estUsd,
    })
  }
}

const usageAfter = await call('/2/usage/tweets')
log({ step: 'usage-after', http: usageAfter.http, error: usageAfter.error, shape: shape(usageAfter.body), estUsd })
process.stderr.write(`done; estimated spend $${estUsd.toFixed(3)} (cap $${BUDGET_USD}); see ${outPath}\n`)
