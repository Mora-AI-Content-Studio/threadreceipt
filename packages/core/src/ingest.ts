// The deep module: one call from a link (or pasted text) to a result that always carries a status.
//
//   url ─▶ parseXUrl ─▶ source.lookup(id) ─▶ classify ─┬─▶ unavailable (reason)
//                                                     └─▶ focal post ─▶ [thread scope] lookup(root) + conversation()
//                                                                        ─▶ reply graph (+ parent lookups) ─▶ items + reasons
//   reasons ─▶ statusFor() ─▶ IngestResult
import { type ApiMedia, type ApiPost, type ApiUser, LookupBody, problemKind, SearchBody } from './api.ts'
import { InputError } from './errors.ts'
import { fromFx } from './fx.ts'
import { parseXUrl } from './identity.ts'
import { MAX_PARENT_LOOKUPS, MAX_SEARCH_PAGES } from './limits.ts'
import { isArticle, paragraphs, repliedTo, toItem } from './posts.ts'
import { type Hint, type Reason, statusFor } from './reasons.ts'
import type { IngestInput, IngestOptions, IngestResult, Item, RawResponse, Scope, XSource } from './types.ts'

const HANDLE = /^[A-Za-z0-9_]{1,15}$/
const ID = /^\d{1,20}$/

type Fetched =
  | {
      ok: true
      post: ApiPost
      users: ApiUser[]
      posts: ApiPost[]
      media: ApiMedia[]
      /** Said by the source's mapping (FxTwitter): what it couldn't check. */
      hints: Hint[]
      reasons: Reason[]
      shape: 'x' | 'fxtwitter'
    }
  | { ok: false; reason: Reason }

function httpReason(status: number): Reason {
  if (status === 0) return 'not_in_recording'
  if (status === 401 || status === 403) return 'auth_failed'
  if (status === 402) return 'quota_exhausted'
  if (status === 429) return 'rate_limited'
  return 'upstream_error'
}

function classifyLookup(res: RawResponse, id: string): Fetched {
  if (res.status !== 200) return { ok: false, reason: httpReason(res.status) }
  const parsed = LookupBody.safeParse(res.body)
  if (!parsed.success) return { ok: false, reason: 'upstream_error' }
  const { data, includes, errors } = parsed.data
  if (!data || data.id !== id) {
    const own = errors?.find((e) => e.resource_id === id) ?? errors?.[0]
    return { ok: false, reason: problemKind(own?.type) ?? 'upstream_error' }
  }
  return {
    ok: true,
    post: data,
    users: includes?.users ?? [],
    posts: includes?.posts ?? includes?.tweets ?? [],
    media: includes?.media ?? [],
    hints: [],
    reasons: [],
    shape: 'x',
  }
}

function classify(res: RawResponse, id: string): Fetched {
  if (res.shape !== 'fxtwitter') return classifyLookup(res, id)
  const fx = fromFx(res.status, res.body, id)
  return fx.ok ? { ...fx, shape: 'fxtwitter' } : fx
}

function base(scope: Scope, now: string, label: string) {
  return {
    schemaVersion: 1 as const,
    scope,
    hints: [] as Hint[],
    suppliedText: null,
    provenance: { retrievedFrom: label, fetchedAt: now, requests: 0 },
  }
}

function finish(partial: Omit<IngestResult, 'status' | 'reasons'>, reasons: Reason[]): IngestResult {
  const unique = [...new Set(reasons)]
  const { schemaVersion, source, kind, scope, hints, items, suppliedText, provenance } = partial
  const status = statusFor(unique)
  return {
    schemaVersion,
    source,
    kind,
    scope,
    status,
    reasons: unique,
    hints: [...new Set(hints)],
    items,
    suppliedText,
    provenance,
  }
}

// The author's own end marker on the last post, for example "5/5". Only this can close a thread's tail.
const END_MARKER = /(\d{1,3})\s*\/\s*(\d{1,3})\s*$/u

export async function ingest(input: IngestInput, options: IngestOptions = {}): Promise<IngestResult> {
  const scope = options.scope ?? 'post'
  const now = options.now ?? new Date().toISOString()

  if ('text' in input) {
    const identity = input.url ? safeParse(input.url) : null
    return finish(
      {
        ...base(scope, now, 'user-text'),
        source: {
          platform: 'x',
          requestedUrl: input.url ?? null,
          canonicalUrl: identity?.canonicalUrl ?? null,
          id: identity?.id ?? null,
        },
        kind: 'text',
        items: [],
        suppliedText: paragraphs(input.text),
      },
      ['user_supplied_text'],
    )
  }

  const identity = parseXUrl(input.url)
  const source = {
    platform: 'x' as const,
    requestedUrl: input.url,
    canonicalUrl: identity.canonicalUrl,
    id: identity.id,
  }
  if (identity.kind === 'article-link') {
    return finish({ ...base(scope, now, options.source?.label ?? 'none'), source, kind: 'article', items: [] }, [
      'article_link_needs_post_url',
    ])
  }
  if (!options.source) throw new InputError('No source. Set X_BEARER_TOKEN, or import a saved API response.')
  const { fallback } = options
  // A thread is searched through the official API, so with a token it goes there from the start (ADR 0010).
  if (fallback && scope === 'thread')
    return fetchAndAssemble(identity.id, identity.handle, scope, fallback, source, now)
  const first = await fetchAndAssemble(identity.id, identity.handle, scope, options.source, source, now)
  // FxTwitter couldn't read it, or says not found (which it can't confirm): ask X itself when there is a token.
  const doubtful = first.reasons.some((r) => r === 'third_party_failed' || r === 'not_found_unconfirmed')
  if (fallback && doubtful) return fetchAndAssemble(identity.id, identity.handle, scope, fallback, source, now)
  return first
}

function safeParse(url: string) {
  try {
    return parseXUrl(url)
  } catch {
    return null
  }
}

async function fetchAndAssemble(
  id: string,
  urlHandle: string | null,
  scope: Scope,
  xs: XSource,
  source: IngestResult['source'],
  now: string,
): Promise<IngestResult> {
  const head = base(scope, now, xs.label)
  let requests = 0
  const lookup = async (postId: string) => {
    requests++
    return classify(await xs.lookup(postId), postId)
  }
  const hints: Hint[] = []
  const done = (items: Item[], reasons: Reason[], kind: IngestResult['kind']) => {
    if (xs.trust === 'import' && items.length > 0) reasons.push('import_unverified')
    return finish({ ...head, hints, provenance: { ...head.provenance, requests }, source, kind, items }, reasons)
  }

  const focal = await lookup(id)
  if (!focal.ok) return done([], [focal.reason], 'post')

  const reasons: Reason[] = [...focal.reasons]
  hints.push(...focal.hints)
  const users = [...focal.users]
  const included = [...focal.posts]
  const media = [...focal.media]
  // A repost: show the original post, with its own author, for both sources. FxTwitter already resolved it.
  const repostOf = focal.post.referenced_posts?.find((r) => r.type === 'retweeted')?.id
  const original = repostOf ? included.find((p) => p.id === repostOf) : undefined
  if (original) {
    focal.post = original
    hints.push('repost_original_shown')
  }
  const focalItem = toItem(focal.post, users, included, reasons, media)
  // X looks posts up by id only, so a link can name any account. Report the real author's URL.
  const realHandle = focalItem.author.handle
  // A repost link names the reposter, so a different author there is expected, not a mismatch.
  if (urlHandle && realHandle && urlHandle.toLowerCase() !== realHandle.toLowerCase()) {
    if (!hints.includes('repost_original_shown')) hints.push('handle_mismatch')
    source = { ...source, canonicalUrl: focalItem.url }
  }
  const kindOf = (items: Item[]) => (isArticle(focal.post) ? 'article' : items.length > 1 ? 'thread' : 'post')

  if ((focal.post.edit_history_post_ids?.length ?? 0) > 1) hints.push('edited')
  if (scope === 'post') {
    const selfReply = Boolean(focal.post.author_id) && focal.post.in_reply_to_user_id === focal.post.author_id
    // Only the author's reply to themselves is part of their thread; a reply to someone else is not.
    if (selfReply) hints.push('in_thread')
    return done([focalItem], reasons, kindOf([focalItem]))
  }

  // Thread scope: one pass over the author's reply graph (design: .scratch/launch-ready/thread-design.md).
  //
  //   nodes = linked post F + the author's root R + the author's posts from search (deduplicated by id)
  //   edge(p) = head (not a reply, or a reply to someone else) | resolved (parent held) | missing (parent not held)
  //             | unknown (a reply to the author with no reference)
  //   walk up from F through resolved edges (looking up a missing parent, at most MAX_PARENT_LOOKUPS in all) to its
  //   top; the thread is the top and its descendants. An unresolved top is a gap. A post outside it whose own top is
  //   unresolved might belong to it, so it is reported as unplaced, never shown. Nothing is placed by guesswork.
  // FxTwitter can't search a conversation; the thread needs the official API (a token).
  if (focal.shape === 'fxtwitter') {
    reasons.push('thread_needs_x_token')
    return done([focalItem], reasons, kindOf([focalItem]))
  }
  const author = focal.post.author_id
  const handle = focalItem.author.handle ?? urlHandle
  const convId = focal.post.conversation_id ?? null
  const rootId = convId ?? focal.post.id
  if (!author || !handle || !HANDLE.test(handle) || !ID.test(rootId)) {
    reasons.push('thread_conversation_unknown')
    return done([focalItem], reasons, kindOf([focalItem]))
  }
  // Without conversation_id the search can only use the linked post's id, which may not be the conversation.
  if (!convId) reasons.push('thread_conversation_unknown')

  const nodes = new Map<string, ApiPost>([[focal.post.id, focal.post]])
  const tried = new Set<string>([focal.post.id])
  if (rootId !== focal.post.id) {
    tried.add(rootId)
    const r = await lookup(rootId)
    if (r.ok) {
      users.push(...r.users)
      included.push(...r.posts)
      media.push(...r.media)
      if (r.post.author_id === author) nodes.set(r.post.id, r.post)
    }
  }

  const search = (pageToken?: string) => {
    requests++
    return xs.conversation(rootId, handle, pageToken)
  }
  const convRes = await search()
  const conv = convRes.status === 200 ? SearchBody.safeParse(convRes.body) : null
  // Full-archive search can return a next_token followed by an empty page, so a token alone doesn't mean more
  // posts: follow it, up to MAX_SEARCH_PAGES pages in all. A later page that fails leaves the rest unchecked.
  let truncated = false
  if (conv?.success) {
    const pages = [conv.data]
    let token = conv.data.meta?.next_token
    for (let page = 1; token && page < MAX_SEARCH_PAGES; page++) {
      const res = await search(token)
      const more = res.status === 200 ? SearchBody.safeParse(res.body) : null
      if (!more?.success) {
        reasons.push('thread_continuation_unverified')
        token = undefined
        break
      }
      pages.push(more.data)
      token = more.data.meta?.next_token
    }
    truncated = Boolean(token)
    for (const pg of pages) {
      users.push(...(pg.includes?.users ?? []))
      included.push(...(pg.includes?.posts ?? pg.includes?.tweets ?? []))
      media.push(...(pg.includes?.media ?? []))
      for (const p of pg.data ?? []) {
        if (p.author_id !== author || nodes.has(p.id)) continue
        // Same rule as a parent lookup: a known conversation must match.
        if (convId && p.conversation_id !== convId) continue
        nodes.set(p.id, p)
      }
    }
    if (truncated) reasons.push('thread_truncated_by_limit')
  } else {
    reasons.push('thread_continuation_unverified')
  }

  type Edge =
    | { kind: 'head' }
    | { kind: 'resolved'; parent: string }
    | { kind: 'missing'; parent: string }
    | { kind: 'unknown' }
  const edgeOf = (p: ApiPost): Edge => {
    const parent = repliedTo(p)
    const to = p.in_reply_to_user_id
    if (!parent && !to) return { kind: 'head' }
    // A reply to someone else starts the author's chain under that reply (a side chain, or a thread under another
    // author's post). The other account's posts are never emitted.
    if (to && to !== author) return { kind: 'head' }
    if (!parent) return { kind: 'unknown' }
    return nodes.has(parent) ? { kind: 'resolved', parent } : { kind: 'missing', parent }
  }

  // A missing parent is looked up once. It counts only if it is the author's, in this conversation, so without a
  // known conversation nothing is looked up (the property test, seed 270, found the gap).
  let lookupsLeft = convId ? MAX_PARENT_LOOKUPS : 0
  const resolveParent = async (q: string) => {
    if (tried.has(q) || lookupsLeft === 0 || !ID.test(q)) return
    tried.add(q)
    lookupsLeft--
    const r = await lookup(q)
    if (!r.ok || r.post.author_id !== author || r.post.conversation_id !== convId) return
    users.push(...r.users)
    included.push(...r.posts)
    nodes.set(r.post.id, r.post)
  }

  // Walk up from the linked post. A cycle is broken at the edge that closes it; the start is the last new post.
  let start = focal.post
  let startEdge: Edge
  let broken: string | null = null
  {
    const seen = new Set<string>([focal.post.id])
    for (;;) {
      let e = edgeOf(start)
      if (e.kind === 'missing') {
        await resolveParent(e.parent)
        e = edgeOf(start)
      }
      if (e.kind === 'resolved' && seen.has(e.parent)) {
        broken = start.id
        startEdge = e
        break
      }
      if (e.kind !== 'resolved') {
        startEdge = e
        break
      }
      seen.add(e.parent)
      start = nodes.get(e.parent) as ApiPost
    }
  }

  const byTime = (a: ApiPost, b: ApiPost) =>
    (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id)
  const childrenOf = () => {
    const children = new Map<string, ApiPost[]>()
    for (const p of [...nodes.values()].sort(byTime)) {
      if (p.id === broken) continue
      const e = edgeOf(p)
      if (e.kind === 'resolved') children.set(e.parent, [...(children.get(e.parent) ?? []), p])
    }
    return children
  }
  const reachable = (children: Map<string, ApiPost[]>) => {
    const out = new Set<string>()
    const stack = [start]
    while (stack.length) {
      const p = stack.pop() as ApiPost
      if (out.has(p.id)) continue
      out.add(p.id)
      stack.push(...(children.get(p.id) ?? []))
    }
    return out
  }
  // Remaining lookups go to posts outside the thread whose parent is missing, oldest first: search most often
  // misses a middle post, and finding it can join the rest to the thread.
  while (lookupsLeft > 0) {
    const inThread = reachable(childrenOf())
    const orphan = [...nodes.values()]
      .filter((p) => !inThread.has(p.id))
      .sort(byTime)
      .map(edgeOf)
      .find((e): e is Extract<Edge, { kind: 'missing' }> => e.kind === 'missing' && !tried.has(e.parent))
    if (!orphan) break
    await resolveParent(orphan.parent)
  }

  const children = childrenOf()
  const items: Item[] = []
  const placed = new Set<string>()
  const visit = (p: ApiPost, missingParentId: string | null) => {
    const item = p.id === focal.post.id ? focalItem : toItem(p, users, included, reasons, media)
    items.push(missingParentId ? { ...item, missingParentId } : item)
    placed.add(p.id)
    const next = (children.get(p.id) ?? []).filter((c) => !placed.has(c.id))
    if (next.length > 1) reasons.push('thread_branched')
    for (const c of next) if (!placed.has(c.id)) visit(c, null)
  }
  // The start's own edge: a head starts the thread. A missing parent is a gap; a reply with no reference, or a loop,
  // leaves the start unknown.
  if (startEdge.kind === 'missing') reasons.push('thread_gap')
  else if (startEdge.kind !== 'head') reasons.push('thread_start_unknown')
  visit(start, startEdge.kind === 'missing' ? startEdge.parent : null)

  // Posts left out: one whose chain tops out at a head is on another chain (out of scope). One whose chain tops out
  // at a missing or unknown parent, or a cycle, could belong to this thread: say so.
  for (const p of nodes.values()) {
    if (placed.has(p.id)) continue
    let top = p
    const seen = new Set<string>([p.id])
    let e = edgeOf(top)
    while (e.kind === 'resolved' && !seen.has(e.parent)) {
      seen.add(e.parent)
      top = nodes.get(e.parent) as ApiPost
      e = edgeOf(top)
    }
    if (e.kind !== 'head') {
      reasons.push('thread_post_unplaced')
      break
    }
  }

  // Search can miss any post that nothing else points to, so a thread built from search is never complete. The
  // author's n/n marker on the last post, matching the count, rules out a missing tail but not a missed reply the
  // author added elsewhere in the thread (found by the property test, seed 13).
  if (conv?.success && !truncated) {
    // The tail is the newest post shown, not the last one visited (a branch can be visited after it).
    const lastPost = [...placed]
      .map((id) => nodes.get(id) as ApiPost)
      .sort(byTime)
      .at(-1) as ApiPost
    const lastText = (lastPost.note_post?.text ?? lastPost.text).trim()
    const m = END_MARKER.exec(lastText)
    const closed = m && m[1] === m[2] && Number(m[2]) === items.length
    reasons.push(closed ? 'thread_replies_unverified' : 'thread_tail_unverified')
  }
  return done(items, reasons, kindOf(items))
}
