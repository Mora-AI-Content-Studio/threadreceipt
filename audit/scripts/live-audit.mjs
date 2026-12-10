#!/usr/bin/env node
// Live audit: runs the real tool on public posts through the official X API, saves each raw API response to
// artifacts/live-raw/<id>.json (git-ignored: it holds post text), replays it to check the result is reproducible,
// and prints status and reasons. Reads X_BEARER_TOKEN from the environment and never prints it.
// Usage: X_BEARER_TOKEN=... node audit/scripts/live-audit.mjs > audit/live-audit.md   (after pnpm build)
import { mkdirSync, writeFileSync } from 'node:fs'
import { billedUsd, ingest, recordedSource, render, worstCaseUsd, xApiSource } from '../../packages/core/dist/index.js'
import { record } from './ledger.mjs'

// Spend cap for one run, in the same worst-case model the site and the $2 test use.
const CAP_USD = 2
let estUsd = 0

const CASES = [
  ['O1', 'short post', 'https://x.com/XDevelopers/status/2102535041532186709', 'post'],
  ['L1', 'long post (note_post)', 'https://x.com/karpathy/status/2015883857489522876', 'post'],
  [
    'Q1',
    'repost of a quote post (live type "reposted")',
    'https://x.com/XDevelopers/status/2128640812502171975',
    'post',
  ],
  ['Q2', 'quote post', 'https://x.com/i/web/status/2128640733284385105', 'post'],
  ['R1', 'reply to another account', 'https://x.com/XDevelopers/status/2128640866881318977', 'post'],
  ['P1', 'thread opener, single-post scope', 'https://x.com/bcherny/status/2017742741636321619', 'post'],
  ['T1', 'thread opener, 12 posts', 'https://x.com/bcherny/status/2017742741636321619', 'thread'],
  ['T2', 'thread opener, 5 posts', 'https://x.com/claudeai/status/1957885810075922627', 'thread'],
  ['M1', 'mid-thread link (post 3 of 5)', 'https://x.com/claudeai/status/1957885814290907267', 'thread'],
  ['M2', 'last post of the thread', 'https://x.com/claudeai/status/1957885818384658937', 'thread'],
  ['A1', 'article', 'https://x.com/addyosmani/status/2128026328871952420', 'post'],
  ['A3', 'article, official account', 'https://x.com/ClaudeDevs/status/2074208949205881033', 'post'],
  ['D1', "founder's example (article)", 'https://x.com/maxxmalist/status/2130456123563991148', 'post'],
  ['A2', 'article reader link (/i/article/)', 'https://x.com/i/article/2128540039353139200', 'post'],
  ['E1', 'post that does not exist', 'https://x.com/XDevelopers/status/1', 'post'],
]

const token = process.env.X_BEARER_TOKEN
if (!token) {
  console.error('X_BEARER_TOKEN is not set; nothing was called.')
  process.exit(2)
}
mkdirSync('artifacts/live-raw', { recursive: true })
const live = xApiSource(token)
const rows = []
for (const [id, what, url, scope] of CASES) {
  // Capture every response as a recording the core can replay.
  const rec = { lookups: {}, conversation: [] }
  const source = {
    label: live.label,
    trust: live.trust,
    lookup: async (pid) => {
      if (estUsd + worstCaseUsd(1) > CAP_USD) return { status: 429, body: { title: 'Audit cap' } }
      const res = await live.lookup(pid)
      const cost = res.status === 200 ? (billedUsd(res.body) ?? worstCaseUsd(1)) : worstCaseUsd(1)
      estUsd += cost
      record({
        script: 'live-audit',
        endpoint: '/2/tweets/:id',
        http: res.status,
        worstUsd: worstCaseUsd(1),
        billedUsd: cost,
      })
      rec.lookups[pid] = res
      return res
    },
    conversation: async (r, h, t) => {
      if (estUsd + worstCaseUsd(100) > CAP_USD) return { status: 429, body: { title: 'Audit cap' } }
      const res = await live.conversation(r, h, t)
      const cost = res.status === 200 ? (billedUsd(res.body) ?? worstCaseUsd(100)) : worstCaseUsd(100)
      estUsd += cost
      record({
        script: 'live-audit',
        endpoint: '/2/tweets/search/all',
        http: res.status,
        worstUsd: worstCaseUsd(100),
        billedUsd: cost,
      })
      rec.conversation.push(res)
      return res
    },
  }
  const result = await ingest({ url }, { source, scope })
  if (!rec.conversation.length) delete rec.conversation
  writeFileSync(
    `artifacts/live-raw/${id}.json`,
    JSON.stringify({ url, scope, recording: rec, markdown: render(result, 'markdown') }, null, 2),
  )
  const replay = await ingest({ url }, { source: recordedSource(rec, { trust: 'fixture' }), scope })
  rows.push({
    id,
    what,
    scope,
    status: result.status,
    reasons: result.reasons.join(', ') || '(none)',
    items: result.items.length,
    requests: result.provenance.requests,
    replay: replay.status === result.status ? 'same' : `DIFFERS (${replay.status})`,
  })
  await new Promise((r) => setTimeout(r, 1100)) // search/all allows one request per second
}
console.log(`# Live audit, ${new Date().toISOString().slice(0, 10)}\n`)
console.log(
  `Real public posts through the official X API, estimated spend $${estUsd.toFixed(3)} (cap $${CAP_USD}). Raw responses are in \`artifacts/live-raw/\` (git-ignored).\n`,
)
console.log('| Case | What | Scope | Status | Reasons | Items | Requests | Replay |')
console.log('|---|---|---|---|---|---|---|---|')
for (const r of rows)
  console.log(
    `| ${r.id} | ${r.what} | ${r.scope} | ${r.status} | ${r.reasons} | ${r.items} | ${r.requests} | ${r.replay} |`,
  )
