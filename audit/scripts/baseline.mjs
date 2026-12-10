#!/usr/bin/env node

// Gate 1 keyless baseline. Approved by the founder on 2026-12-09: anonymous r.jina.ai, the public FxTwitter API,
// and competitor websites, on public X URLs only. Stores metrics and hashes, never post text.
// Optional free-tier keys are read from the environment and never printed: JINA_API_KEY, FIRECRAWL_API_KEY.
//
// Usage: node audit/scripts/baseline.mjs audit/scripts/inputs.json > audit/baseline-raw.json

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const MAX_REQUESTS = Number(process.env.BASELINE_MAX_REQUESTS ?? 30)
const UA = 'social-ingest-audit/0.1 (open-source research)'
const TIMEOUT_MS = 20_000
let requests = 0

const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)

// Words that show a login wall or error shell instead of content.
const SHELL_MARKERS = [
  /JavaScript is not available/i,
  /Something went wrong, but don.t fret/i,
  /Log in to X|Sign in to X|Sign up for X/i,
  /This page doesn.t exist/i,
  /Hmm\.\.\.this page/i,
  // Added after run 1: the /i/article/ case redirected to a login page these patterns missed.
  /Final URL: \S*\/(?:onboarding|login|flow)\b/i,
  /Continue with (?:Google|Apple|phone)/i,
]

async function get(url, headers = {}) {
  if (requests >= MAX_REQUESTS) return { skipped: 'request cap reached' }
  requests++
  const started = performance.now()
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, ...headers },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const text = await res.text()
    return { status: res.status, ms: Math.round(performance.now() - started), text, headers: res.headers }
  } catch (err) {
    return { error: String(err?.name ?? err), ms: Math.round(performance.now() - started) }
  }
}

// Word-level recall of `reference` inside `candidate`, so we can tell whether a reader returned the post body
// without storing either text.
function recall(reference, candidate) {
  const words = (s) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const ref = words(reference)
  if (ref.length === 0) return null
  const cand = new Set(words(candidate))
  return Number((ref.filter((w) => cand.has(w)).length / ref.length).toFixed(3))
}

function idFromUrl(url) {
  const m = /\/(?:status|article)\/(\d+)/.exec(url)
  return m?.[1] ?? null
}

async function fx(input) {
  const id = idFromUrl(input.url)
  const out = {}
  const status = await get(`https://api.fxtwitter.com/2/status/${id}`)
  out.status = summarizeFx(status)
  if (input.kind === 'thread') {
    const thread = await get(`https://api.fxtwitter.com/2/thread/${id}`)
    out.thread = summarizeFx(thread)
  }
  return { out, referenceText: extractFxText(status) }
}

function parseJson(r) {
  try {
    return JSON.parse(r.text)
  } catch {
    return null
  }
}

function extractFxText(r) {
  const j = r?.text ? parseJson(r) : null
  const s = j?.status ?? j?.tweet
  if (!s) return ''
  const blocks = s.article?.content?.blocks?.map((b) => b.text ?? '').join('\n') ?? ''
  return [s.raw_text?.text ?? s.text ?? '', blocks].join('\n')
}

function summarizeFx(r) {
  if (!r || r.error || r.skipped) return r && { error: r.error, skipped: r.skipped, ms: r.ms }
  const j = parseJson(r)
  const s = j?.status ?? j?.tweet
  const article = s?.article
  return {
    http: r.status,
    ms: r.ms,
    code: j?.code,
    tombstone: s?.tombstone ?? s?.reason ?? null,
    textChars: (s?.raw_text?.text ?? s?.text ?? '').length,
    textHash: s ? sha(s?.raw_text?.text ?? s?.text ?? '') : null,
    isNoteTweet: Boolean(s?.is_note_tweet),
    article: article
      ? {
          title: Boolean(article.title),
          blocks: article.content?.blocks?.length ?? 0,
          blockTypes: [...new Set((article.content?.blocks ?? []).map((b) => b.type))],
          previewChars: (article.preview_text ?? '').length,
          bodyChars: (article.content?.blocks ?? []).reduce((n, b) => n + (b.text?.length ?? 0), 0),
        }
      : null,
    threadPosts: Array.isArray(j?.thread) ? j.thread.length : j?.thread === null ? 'null' : undefined,
    bytes: r.text.length,
  }
}

async function jina(input, referenceText) {
  const headers = { Accept: 'text/plain', 'X-Respond-With': 'markdown' }
  if (process.env.JINA_API_KEY) headers.Authorization = `Bearer ${process.env.JINA_API_KEY}`
  const r = await get(`https://r.jina.ai/${input.url}`, headers)
  if (r.error || r.skipped)
    return { error: r.error, skipped: r.skipped, ms: r.ms, keyed: Boolean(process.env.JINA_API_KEY) }
  return {
    http: r.status,
    ms: r.ms,
    keyed: Boolean(process.env.JINA_API_KEY),
    chars: r.text.length,
    hash: sha(r.text),
    shellMarkers: SHELL_MARKERS.filter((m) => m.test(r.text)).map(String),
    recallOfFxText: referenceText ? recall(referenceText, r.text) : null,
  }
}

async function xmd(input, referenceText) {
  // x-md's public URL swap. It serves Markdown when asked for it.
  const u = new URL(input.url)
  const r = await get(`https://mdfromx.com${u.pathname}`, { Accept: 'text/markdown' })
  if (r.error || r.skipped) return { error: r.error, skipped: r.skipped, ms: r.ms }
  return {
    http: r.status,
    ms: r.ms,
    contentType: r.headers.get('content-type'),
    xSource: r.headers.get('x-source'),
    xPostCount: r.headers.get('x-post-count'),
    xWarnings: r.headers.get('x-warnings'),
    chars: r.text.length,
    hash: sha(r.text),
    mentionsPartial: /partial|truncat|incomplete|may be limited|unavailable/i.test(r.text),
    recallOfFxText: referenceText ? recall(referenceText, r.text) : null,
  }
}

const inputs = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const results = []
for (const input of inputs) {
  const { out: fxtwitter, referenceText } = await fx(input)
  const row = {
    id: input.id,
    url: input.url,
    kind: input.kind,
    why: input.why,
    fxtwitter,
    jina: await jina(input, referenceText),
    xmd: await xmd(input, referenceText),
  }
  results.push(row)
  process.stderr.write(`${input.id} done (${requests} requests)\n`)
}
process.stdout.write(
  `${JSON.stringify(
    {
      runAt: new Date().toISOString(),
      node: process.version,
      evidence: 'measured',
      requests,
      note: 'Metrics and hashes only. No post text stored. recallOfFxText = share of FxTwitter words found in the output.',
      results,
    },
    null,
    2,
  )}\n`,
)
