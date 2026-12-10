// Preloaded with `node --import` into another tool's CLI: replaces fetch so every X API call is answered from a
// recording (STUB_RECORDING, a JSON file) and nothing reaches the network. A request the recording doesn't hold
// throws, and the harness reports that case as a harness gap rather than scoring it.
import { readFileSync, writeFileSync } from 'node:fs'

const rec = JSON.parse(readFileSync(process.env.STUB_RECORDING, 'utf8'))
const log = process.env.STUB_LOG
const asked = []
let page = 0

globalThis.fetch = async (input) => {
  const url = new URL(typeof input === 'string' ? input : input.url)
  asked.push(url.pathname)
  if (log) writeFileSync(log, JSON.stringify(asked))
  if (url.hostname !== 'api.x.com') throw new TypeError(`blocked: ${url.hostname}`)
  let res
  const m = /^\/2\/tweets\/(\d+)$/.exec(url.pathname)
  if (m) res = rec.lookups[m[1]]
  else if (url.pathname.startsWith('/2/tweets/search/')) {
    const pages = Array.isArray(rec.conversation) ? rec.conversation : rec.conversation ? [rec.conversation] : []
    res = pages[page++]
  }
  if (!res) throw new TypeError(`not in recording: ${url.pathname}`)
  let body = res.body
  // X sends user objects only when the request asks for them.
  if (process.env.STUB_USERS_ONLY_IF_ASKED && !url.searchParams.has('user.fields') && body?.includes?.users) {
    const { users: _u, ...rest } = body.includes
    body = { ...body, includes: rest }
  }
  return new Response(JSON.stringify(body), {
    status: res.status,
    headers: { 'content-type': 'application/json' },
  })
}
