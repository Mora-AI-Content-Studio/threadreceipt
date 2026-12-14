import { z } from 'zod'
import { InputError } from './errors.ts'
import type { RawResponse, XSource } from './types.ts'

const Response = z.object({ status: z.number().int(), body: z.unknown() })
// `conversation` is one search page, or a list of pages linked by each page's meta.next_token.
const Recording = z.object({
  lookups: z.record(z.string(), Response),
  conversation: z.union([Response, z.array(Response)]).optional(),
})
export type Recording = z.infer<typeof Recording>

/**
 * Replays a saved recording of official X API responses. Used for imports ("bring your own API response") and for
 * fixtures. Imports are capped at `unknown` by the core (reason `import_unverified`); fixtures stand in for live
 * responses in tests. A request the recording doesn't hold returns status 0, which the core reports as `not_in_recording`.
 */
/** A raw single-post response (`{ data: { id }, includes? }`, as saved from GET /2/tweets/:id) becomes a recording. */
function asRecording(value: unknown): unknown {
  if (!value || typeof value !== 'object' || 'lookups' in value) return value
  const data = (value as { data?: unknown }).data
  const id = data && typeof data === 'object' ? (data as { id?: unknown }).id : undefined
  return typeof id === 'string' ? { lookups: { [id]: { status: 200, body: value } } } : value
}

export function recordedSource(
  recording: unknown,
  options: { trust?: 'fixture' | 'import'; label?: string } = {},
): XSource {
  const trust = options.trust ?? 'import'
  const parsed = Recording.safeParse(asRecording(recording))
  if (!parsed.success) {
    throw new InputError(
      `Not a valid recording: ${parsed.error.issues[0]?.path.join('.') || 'root'} ${parsed.error.issues[0]?.message ?? ''}`,
    )
  }
  const rec = parsed.data
  const missing: RawResponse = { status: 0, body: null }
  return {
    label: options.label ?? (trust === 'import' ? 'import' : 'recording'),
    trust,
    lookup: async (id) => rec.lookups[id] ?? missing,
    conversation: async (_rootId, _handle, pageToken) => {
      const pages =
        rec.conversation === undefined ? [] : Array.isArray(rec.conversation) ? rec.conversation : [rec.conversation]
      if (!pageToken) return pages[0] ?? missing
      // The page after the one whose next_token was passed; a token the recording doesn't continue is missing.
      const i = pages.findIndex(
        (p) => (p.body as { meta?: { next_token?: string } } | null)?.meta?.next_token === pageToken,
      )
      return (i >= 0 ? pages[i + 1] : undefined) ?? missing
    },
  }
}

const POST_FIELDS = 'article,article_title,note_post,conversation_id,created_at,entities,attachments'
// referenced_posts.id.author_id returns a quoted post's author; without it X sends the quote but not who wrote it.
// Not in X OpenAPI 2.175; accepted live on lookup and full-archive search (2026-12-13, spend ledger).
const EXPANSIONS = 'author_id,referenced_posts,referenced_posts.id.author_id,in_reply_to_user_id'
const USER_FIELDS = 'name,username'
const TIMEOUT_MS = 10_000

/** X IDs carry their creation time (ms since 2010-11-04T01:42:54.657Z, shifted left 22 bits). One second earlier. */
export function startTimeFor(rootId: string): { start_time?: string } {
  if (!/^\d{1,20}$/.test(rootId)) return {}
  const ms = Number((BigInt(rootId) >> 22n) + 1288834974657n) - 1000
  // Full-archive search starts at 2006-03-21; older or pre-Snowflake IDs fall back to that.
  return { start_time: new Date(Math.max(ms, Date.UTC(2006, 2, 21))).toISOString() }
}

/** The exact query every live request sends. Exported so the capped API test sends the same thing. */
export const X_API_QUERY = { 'post.fields': POST_FIELDS, expansions: EXPANSIONS, 'user.fields': USER_FIELDS } as const

/**
 * Live official X API. The token stays inside this closure: it is never put in a URL, a result or an error message.
 * Full-archive search per thread page (`searchPageSize` posts, 10 to 100, default 100); no retries. Each search
 * sets start_time from the root's ID: without it, full-archive search covers only the last 30 days.
 */
export function xApiSource(
  token: string,
  options: { baseUrl?: string; fetch?: typeof fetch; searchPageSize?: number } = {},
): XSource {
  if (!token) throw new InputError('X_BEARER_TOKEN is empty.')
  const base = options.baseUrl ?? 'https://api.x.com'
  // The token only ever goes to api.x.com over https, or to a local test server.
  const parsed = new URL(base)
  const local = parsed.protocol === 'http:' && (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')
  if (!(parsed.protocol === 'https:' && parsed.hostname === 'api.x.com') && !local) {
    throw new InputError('The X API base URL must be https://api.x.com (or a local test server).')
  }
  const doFetch = options.fetch ?? fetch
  const pageSize = String(Math.min(100, Math.max(10, Math.trunc(options.searchPageSize ?? 100))))
  async function get(path: string, params: Record<string, string>): Promise<RawResponse> {
    const url = new URL(path, base)
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
    try {
      const res = await doFetch(url, {
        headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'threadreceipt/0.0.0' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: 'error',
      })
      const body = await res.json().catch(() => null)
      return { status: res.status, body }
    } catch {
      return { status: 599, body: null }
    }
  }
  const fields = X_API_QUERY
  return {
    label: 'x-api',
    trust: 'live',
    lookup: (id) => get(`/2/tweets/${encodeURIComponent(id)}`, fields),
    conversation: (rootId, handle, pageToken) =>
      get('/2/tweets/search/all', {
        query: `conversation_id:${rootId} from:${handle}`,
        max_results: pageSize,
        ...startTimeFor(rootId),
        ...(pageToken ? { next_token: pageToken } : {}),
        ...fields,
      }),
  }
}
