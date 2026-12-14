// The link swap: an agent replaces x.com (or twitter.com) in a post link with this site's host and fetches it, for
// example https://threadreceipt.com/ada_example/status/123. It is a fifth transport (ADR 0009): it holds no conversion
// logic and goes through the same convertUrl and liveGate as the page, so the key, the spend budget, the per-IP limit
// and the kill switch all apply. Samples always convert; other posts reach X only when LIVE_LINK_SWAP is 'on' too.
import { type ConvertState, convertUrl, type LiveProvider } from '@/lib/convert'
import { liveGate } from '@/lib/live'
import { clientIp } from '@/lib/request'
import { SITE_URL } from '@/lib/site'

type Env = Record<string, string | undefined>

const FALLBACK = `Other ways to read it: the remote MCP server at ${SITE_URL}/api/mcp (tool read_post), or the command line with your own X API token: npx threadreceipt <link>.`

const REFUSED: Record<Exclude<ConvertState['kind'], 'result' | 'input-error' | 'idle'>, [number, string]> = {
  'live-off': [
    503,
    `Live conversion of this link is off on this site; only the sample posts convert here. ${FALLBACK}`,
  ],
  'budget-used': [503, `This site's X API budget is used up for now. ${FALLBACK}`],
  'rate-limited': [429, 'Too many conversions from this address. Wait a minute and try again.'],
  error: [502, 'Something went wrong while converting. Nothing was returned; try again later.'],
}

const BASE_HEADERS = {
  // Converted posts are X content: never indexed, never cached, never stored.
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'private, no-store',
  Vary: 'Accept',
  'X-Content-Type-Options': 'nosniff',
}

/**
 * A request that may reach X: a GET a person or an agent made on purpose. HEAD (link checkers, unfurlers) and loads
 * from inside another page (an <img>, <script> or <iframe> pointing here, where every visitor's browser would be a new
 * address for the per-IP limit) still answer, but only from the samples. Agents send no Sec-Fetch headers.
 */
function mayGoLive(request: Request): boolean {
  if (request.method !== 'GET') return false
  const dest = request.headers.get('sec-fetch-dest')
  const mode = request.headers.get('sec-fetch-mode')
  if (mode === 'no-cors') return false
  return dest === null || dest === 'document' || dest === 'empty'
}

/** Browsers ask for HTML and would download text/markdown, so they get the same text as text/plain. */
function textType(request: Request): string {
  const accept = request.headers.get('accept') ?? ''
  return accept.includes('text/html') && !accept.includes('text/markdown') ? 'text/plain' : 'text/markdown'
}

function flag(v: string | null): boolean {
  return v !== null && ['1', 'true', 'yes', 'on', ''].includes(v.toLowerCase())
}

/** Answers a swapped link. `xPath` is the path after the host, as X would have it: /handle/status/123. */
export async function respondToSwap(request: Request, xPath: string, env: Env = process.env): Promise<Response> {
  const query = new URL(request.url).searchParams
  const thread = flag(query.get('thread'))
  const json = query.get('format') === 'json'
  const live: LiveProvider | undefined =
    env.LIVE_LINK_SWAP === 'on' && mayGoLive(request) ? () => liveGate(clientIp(request.headers), env) : undefined
  const state = await convertUrl(`https://x.com${xPath}`, thread, undefined, live)

  if (state.kind === 'result') {
    return new Response(json ? state.json : state.markdown, {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        'Content-Type': `${json ? 'application/json' : textType(request)}; charset=utf-8`,
        // The receipt's status, so a client can branch on it without parsing the body.
        'X-Threadreceipt-Status': state.result.status,
      },
    })
  }
  const [status, message] =
    state.kind === 'input-error' || state.kind === 'idle'
      ? [400, state.kind === 'input-error' ? state.message : 'Give an X post link.']
      : REFUSED[state.kind]
  return new Response(`${message}\n`, {
    status,
    headers: { ...BASE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
