#!/usr/bin/env node
// Capped official X API test, approved by the founder on 2026-12-09 (hard cap $2).
// Questions: does `article` return the full body, and in what shape? Does note_tweet return long posts? What does
// a thread cost? Reads X_BEARER_TOKEN from the environment and never prints it. Stores shapes, counts and hashes
// only, never post text.
//
// Usage: set -a; . ./.env.local; set +a; node audit/scripts/xapi-test.mjs audit/scripts/inputs.json > audit/xapi-test.json

import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const token = process.env.X_BEARER_TOKEN
if (!token) {
  console.error('X_BEARER_TOKEN is not set. Add it to .env.local; nothing was called.')
  process.exit(2)
}

// $0.005 per post read, $0.010 per user read (audit/primary-sources.md section 1). Budget in reads, conservatively
// counting every returned post and user object as billed.
const BUDGET_USD = 2
let spentUsd = 0
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)

async function call(path) {
  if (spentUsd >= BUDGET_USD - 0.1) return { skipped: 'budget' }
  const started = performance.now()
  const res = await fetch(`https://api.x.com${path}`, {
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'social-ingest-audit/0.1' },
    signal: AbortSignal.timeout(20_000),
  })
  const body = await res.json().catch(() => null)
  const posts = (Array.isArray(body?.data) ? body.data.length : body?.data ? 1 : 0) + (body?.includes?.tweets?.length ?? 0)
  const users = body?.includes?.users?.length ?? 0
  spentUsd += posts * 0.005 + users * 0.01
  return { http: res.status, ms: Math.round(performance.now() - started), body, posts, users, rateRemaining: res.headers.get('x-rate-limit-remaining') }
}

// Describe a value's shape without its text: keys, types, lengths.
function shape(v, depth = 0) {
  if (v === null || v === undefined) return v
  if (typeof v === 'string') return `string(${v.length})`
  if (typeof v !== 'object') return typeof v
  if (Array.isArray(v)) return depth > 3 ? `array(${v.length})` : { array: v.length, first: shape(v[0], depth + 1) }
  if (depth > 3) return 'object'
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x, depth + 1)]))
}

const FIELDS = 'tweet.fields=article,note_tweet,conversation_id,author_id,created_at,entities,referenced_tweets'
const EXPANSIONS = 'expansions=author_id,article.cover_media,article.media_entities'

const inputs = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const results = []
for (const input of inputs) {
  const id = /\/(?:status|article)\/(\d+)/.exec(input.url)?.[1]
  const r = await call(`/2/tweets/${id}?${FIELDS}&${EXPANSIONS}`)
  const d = r.body?.data
  const row = {
    id: input.id,
    kind: input.kind,
    http: r.http,
    ms: r.ms,
    skipped: r.skipped,
    errors: r.body?.errors?.map((e) => ({ title: e.title, type: e.type })),
    textChars: d?.text?.length,
    noteTweetChars: d?.note_tweet?.text?.length,
    articleShape: shape(d?.article),
    articleTextHash: d?.article?.plain_text ? sha(d.article.plain_text) : undefined,
    conversationId: d?.conversation_id ? d.conversation_id === id : undefined,
  }
  if (input.kind === 'thread' && d?.conversation_id) {
    const author = r.body?.includes?.users?.[0]?.username
    const q = encodeURIComponent(`conversation_id:${d.conversation_id} from:${author}`)
    const t = await call(`/2/tweets/search/recent?query=${q}&max_results=100&tweet.fields=in_reply_to_user_id,created_at`)
    row.threadSearch = { http: t.http, returned: Array.isArray(t.body?.data) ? t.body.data.length : 0, errors: t.body?.errors?.map((e) => e.title), skipped: t.skipped }
  }
  results.push(row)
  process.stderr.write(`${input.id}: http ${r.http}, est spent $${spentUsd.toFixed(3)}\n`)
}
process.stdout.write(JSON.stringify({ runAt: new Date().toISOString(), evidence: 'measured', estSpentUsd: Number(spentUsd.toFixed(3)), budgetUsd: BUDGET_USD, results }, null, 2) + '\n')
