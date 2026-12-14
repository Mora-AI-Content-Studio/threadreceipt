// A local stand-in for the official X API that answers from a recording, so any transport that holds a token (the
// CLI, the stdio MCP server, the site's live path, e2e) can run any fixture through the real xApiSource. The base-URL
// lock in xApiSource allows http://127.0.0.1 only for this.
//
//   GET /2/tweets/:id        ─▶ recording.lookups[id]
//   GET /2/tweets/search/all ─▶ the first page, or with next_token the page after the one that carried it
//   anything else, or a request the recording doesn't hold ─▶ 503, as an X outage would answer
import { createServer, type Server } from 'node:http'
import type { Recording } from '../packages/core/src/sources.ts'

type Response = Recording['lookups'][string]
const UNAVAILABLE: Response = { status: 503, body: { title: 'Service Unavailable' } }

/** The recorded response for one request path (with its query string). */
export function answer(recording: Recording, path: string): Response {
  const url = new URL(path, 'http://127.0.0.1')
  const lookup = /^\/2\/tweets\/(\d{1,20})$/.exec(url.pathname)
  if (lookup?.[1]) return recording.lookups[lookup[1]] ?? UNAVAILABLE
  if (url.pathname === '/2/tweets/search/all') {
    const c = recording.conversation
    const pages = c === undefined ? [] : Array.isArray(c) ? c : [c]
    const token = url.searchParams.get('next_token')
    if (!token) return pages[0] ?? UNAVAILABLE
    const i = pages.findIndex((p) => (p.body as { meta?: { next_token?: string } } | null)?.meta?.next_token === token)
    return (i >= 0 ? pages[i + 1] : undefined) ?? UNAVAILABLE
  }
  return UNAVAILABLE
}

/** A fetch that answers from the recording, for xApiSource's `fetch` option. Records each request path. */
export function standInFetch(recording: Recording): { fetch: typeof fetch; paths: string[] } {
  const paths: string[] = []
  const f = (async (input: URL | string | Request) => {
    const u = new URL(input instanceof Request ? input.url : String(input))
    paths.push(u.pathname + u.search)
    const res = answer(recording, u.pathname + u.search)
    return new Response(JSON.stringify(res.body), {
      status: res.status,
      headers: { 'content-type': 'application/json' },
    })
  }) as typeof fetch
  return { fetch: f, paths }
}

/** The same over HTTP on 127.0.0.1, for transports that run as their own process. `/health` answers ok. */
export function serveStandIn(recording: Recording, port = 0): Promise<{ server: Server; baseUrl: string }> {
  const server = createServer((req, res) => {
    if (req.url === '/health') return res.end('ok')
    const r = answer(recording, req.url ?? '/')
    res.writeHead(r.status, { 'content-type': 'application/json' })
    res.end(JSON.stringify(r.body))
  })
  return new Promise((resolve) =>
    server.listen(port, '127.0.0.1', () => {
      const a = server.address()
      resolve({ server, baseUrl: `http://127.0.0.1:${typeof a === 'object' && a ? a.port : port}` })
    }),
  )
}
