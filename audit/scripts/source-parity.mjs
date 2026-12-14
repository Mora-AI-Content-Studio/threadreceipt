#!/usr/bin/env node
// Source parity (ADR 0010): FxTwitter against the official X API on the live-audit posts. Free: it calls only
// api.fxtwitter.com (no key); the official side is the saved raw responses in artifacts/live-raw/ (2026-12-10).
// Writes FxTwitter's raw answers to artifacts/fx-raw/ (git-ignored, real post text) and prints one row per post.
// Exits 1 when any post's text, author, quote or article body differs, so a mapping change can't drift silently.
// Two levels: the raw fields, then the whole pipeline (ingest() on each side, items compared: words, author, quote).
// Usage: node audit/scripts/source-parity.mjs [--offline]   (--offline reuses artifacts/fx-raw/)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { blockText, ingest, recordedSource } from '../../packages/core/src/index.ts'

const root = new URL('../../', import.meta.url).pathname
const liveDir = join(root, 'artifacts/live-raw')
const fxDir = join(root, 'artifacts/fx-raw')
const offline = process.argv.includes('--offline')
mkdirSync(fxDir, { recursive: true })

// Links and whitespace are rendered differently by the two sources (t.co versus expanded); the words must match.
const norm = (t) =>
  (t ?? '')
    .replace(/\s?\(https?:\/\/[^\s)]+\)/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/```\w*/g, '')
    .replace(/\s+/g, '')

// The pipeline's view of one result: what an agent would read, minus links and layout.
const view = (r) =>
  r.items.map((it) => ({
    author: it.author.handle,
    words: norm([it.article?.title ?? '', ...it.blocks.map(blockText)].join(' ')),
    quote: it.quoted ? `${it.quoted.id}@${it.quoted.author.handle}` : null,
  }))
async function pipeline(id, xRes, fxRes) {
  const url = { url: `https://x.com/i/web/status/${id}` }
  const x = await ingest(url, { source: recordedSource({ lookups: { [id]: xRes } }, { trust: 'fixture' }) })
  const f = await ingest(url, {
    source: recordedSource(
      { lookups: { [id]: { status: fxRes.http, body: fxRes.body, shape: 'fxtwitter' } } },
      { trust: 'fixture' },
    ),
  })
  const a = view(x)[0]
  const b = view(f)[0]
  if (!a || !b) return ['pipeline:empty']
  const bad = []
  // X's article plain_text moves code blocks out of place; FxTwitter keeps them where the author put them. Same
  // characters in another order is a note, not a failure.
  const sorted = (w) => [...w].sort().join('')
  if (a.words !== b.words)
    bad.push(sorted(a.words) === sorted(b.words) ? 'note:code-blocks-reordered-by-x' : 'pipeline:words')
  // Saved official responses from before the author expansion have no author to compare; that is the X side's gap.
  if (a.author == null) bad.push('note:x-saved-without-author')
  else {
    if (a.author !== b.author) bad.push('pipeline:author')
    if ((a.quote?.split('@')[0] ?? null) !== (b.quote?.split('@')[0] ?? null)) bad.push('pipeline:quote')
  }
  return bad
}

async function fx(id) {
  const file = join(fxDir, `${id}.json`)
  if (offline && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
  const res = await fetch(`https://api.fxtwitter.com/2/status/${id}`, {
    headers: { 'User-Agent': 'threadreceipt-parity' },
    signal: AbortSignal.timeout(15_000),
  })
  const out = { http: res.status, body: await res.json().catch(() => null) }
  writeFileSync(file, JSON.stringify(out))
  return out
}

const rows = []
let fail = 0
for (const name of readdirSync(liveDir)
  .filter((f) => f.endsWith('.json'))
  .sort()) {
  const saved = JSON.parse(readFileSync(join(liveDir, name), 'utf8'))
  const lookups = (saved.recording ?? saved).lookups ?? {}
  const [id, res] = Object.entries(lookups)[0] ?? []
  // Not-found (X answers 200 with errors and no data) and link-only cases have no official text to compare.
  const d = res?.body?.data
  if (!id || res?.status !== 200 || !d) continue
  const users = Object.fromEntries((res.body.includes?.users ?? []).map((u) => [u.id, u.username]))
  const got = await fx(id)
  const s = got.body?.status
  if (!s) {
    rows.push([name, `FxTwitter ${got.http}`, '', '', ''])
    fail++
    continue
  }
  // A repost: X returns "RT @…" text; FxTwitter returns the original post. Compare the original.
  const repost = d.referenced_posts?.find((r) => r.type === 'retweeted' || r.type === 'reposted')
  const orig = repost ? res.body.includes?.posts?.find((p) => p.id === repost.id) : null
  const o = orig ?? d
  const otext = o.note_post?.text ?? o.note_tweet?.text ?? o.text
  const checks = {
    text: norm(otext) === norm(s.raw_text?.text),
    // The saved official response may lack the original's author (older query); then there is nothing to compare.
    author: users[o.author_id] === undefined || users[o.author_id] === s.author?.screen_name,
    quote: (o.referenced_posts?.find((r) => r.type === 'quoted')?.id ?? null) === (s.quote?.id ?? null),
    media: (o.attachments?.media_keys?.length ?? 0) === (s.media?.all?.length ?? 0),
  }
  if (o.article) {
    const blocks = s.article?.content?.blocks ?? []
    checks.article = norm(o.article.plain_text) === norm(blocks.map((b) => b.text).join(''))
  }
  const bad = Object.entries(checks)
    .filter(([, ok]) => !ok)
    .map(([k]) => k)
  // Reposts differ by design at the pipeline level on old saved responses (no original in includes); skip those.
  if (!repost || orig) bad.push(...(await pipeline(id, res, got)))
  const diffs = bad.filter((b) => !b.startsWith('note:'))
  const notes = bad.filter((b) => b.startsWith('note:')).map((b) => b.slice(5))
  if (diffs.length) fail++
  rows.push([
    name.replace('.json', ''),
    diffs.length ? `DIFF ${diffs.join(',')}` : 'same',
    repost ? 'repost' : '',
    notes.length ? `(${notes.join(', ')})` : '',
  ])
}
for (const r of rows) console.log(r.filter(Boolean).join('  '))
console.log(`${rows.length - fail}/${rows.length} posts match`)
process.exit(fail ? 1 : 0)
