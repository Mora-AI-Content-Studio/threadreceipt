// The deep module: one call from a link (or pasted text) to a result that always carries a status.
//
//   url ─▶ parseXUrl ─▶ source.lookup(id) ─▶ classify ─┬─▶ unavailable (reason)
//                                                     └─▶ focal post ─▶ [thread scope] lookup(root) + conversation()
//                                                                        ─▶ self-reply chain ─▶ items + reasons
//   reasons ─▶ statusFor() ─▶ IngestResult
import { type ApiPost, type ApiUser, LookupBody, problemKind, SearchBody } from './api.ts'
import { InputError } from './errors.ts'
import { parseXUrl } from './identity.ts'
import { isArticle, paragraphs, repliedTo, toItem } from './posts.ts'
import { type Hint, type Reason, statusFor } from './reasons.ts'
import type { IngestInput, IngestOptions, IngestResult, Item, RawResponse, Scope, XSource } from './types.ts'

const HANDLE = /^[A-Za-z0-9_]{1,15}$/
const ID = /^\d{1,20}$/

type Fetched = { ok: true; post: ApiPost; users: ApiUser[]; posts: ApiPost[] } | { ok: false; reason: Reason }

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
  return { ok: true, post: data, users: includes?.users ?? [], posts: includes?.posts ?? includes?.tweets ?? [] }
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

/** Search pages per thread: the first page plus up to three follow-ups. */
export const MAX_SEARCH_PAGES = 4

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
  return fetchAndAssemble(identity.id, identity.handle, scope, options.source, source, now)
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
    return classifyLookup(await xs.lookup(postId), postId)
  }
  const hints: Hint[] = []
  const done = (items: Item[], reasons: Reason[], kind: IngestResult['kind']) => {
    if (xs.trust === 'import' && items.length > 0) reasons.push('import_unverified')
    return finish({ ...head, hints, provenance: { ...head.provenance, requests }, source, kind, items }, reasons)
  }

  const focal = await lookup(id)
  if (!focal.ok) return done([], [focal.reason], 'post')

  const reasons: Reason[] = []
  const users = [...focal.users]
  const included = [...focal.posts]
  const focalItem = toItem(focal.post, users, included, reasons)
  // X looks posts up by id only, so a link can name any account. Report the real author's URL.
  const realHandle = focalItem.author.handle
  if (urlHandle && realHandle && urlHandle.toLowerCase() !== realHandle.toLowerCase()) {
    hints.push('handle_mismatch')
    source = { ...source, canonicalUrl: focalItem.url }
  }
  const kindOf = (items: Item[]) => (isArticle(focal.post) ? 'article' : items.length > 1 ? 'thread' : 'post')

  if ((focal.post.edit_history_post_ids?.length ?? 0) > 1) hints.push('edited')
  if (scope === 'post') {
    const selfReply = Boolean(focal.post.author_id) && focal.post.in_reply_to_user_id === focal.post.author_id
    const inThread = (focal.post.conversation_id && focal.post.conversation_id !== focal.post.id) || selfReply
    if (inThread) hints.push('in_thread')
    return done([focalItem], reasons, kindOf([focalItem]))
  }

  // Thread scope: the author's self-reply chain.
  const author = focal.post.author_id
  const handle = focalItem.author.handle ?? urlHandle
  const rootId = focal.post.conversation_id ?? focal.post.id
  if (!author || !handle || !HANDLE.test(handle) || !ID.test(rootId)) {
    reasons.push('thread_continuation_unverified')
    return done([focalItem], reasons, kindOf([focalItem]))
  }

  let root: ApiPost | null = focal.post.id === rootId ? focal.post : null
  if (!root) {
    const r = await lookup(rootId)
    if (r.ok) {
      root = r.post
      users.push(...r.users)
      included.push(...r.posts)
    }
  }
  const ownRoot = root && root.author_id === author ? root : null
  const isSelfReply = (p: ApiPost) => p.in_reply_to_user_id === author && repliedTo(p) !== null

  requests++
  const convRes = await xs.conversation(rootId, handle)
  const conv = convRes.status === 200 ? SearchBody.safeParse(convRes.body) : null
  // Full-archive search can return a next_token followed by an empty page, so a token alone doesn't mean more
  // posts: follow it, up to MAX_SEARCH_PAGES pages in all. A later page that fails leaves the rest unchecked.
  if (conv?.success) {
    let token = conv.data.meta?.next_token
    for (let page = 1; token && page < MAX_SEARCH_PAGES; page++) {
      requests++
      const res = await xs.conversation(rootId, handle, token)
      const more = res.status === 200 ? SearchBody.safeParse(res.body) : null
      if (!more?.success) {
        reasons.push('thread_continuation_unverified')
        token = undefined
        break
      }
      conv.data.data = [...(conv.data.data ?? []), ...(more.data.data ?? [])]
      conv.data.includes = {
        users: [...(conv.data.includes?.users ?? []), ...(more.data.includes?.users ?? [])],
        posts: [
          ...(conv.data.includes?.posts ?? conv.data.includes?.tweets ?? []),
          ...(more.data.includes?.posts ?? more.data.includes?.tweets ?? []),
        ],
      }
      token = more.data.meta?.next_token
    }
    conv.data.meta = { ...conv.data.meta, next_token: token }
  }
  if (!conv?.success) {
    reasons.push('thread_continuation_unverified')
    // Without search, only what is certain: the root only if the linked post replies to it directly. A self-reply
    // to any other post is a known gap; which chain it belongs to can't be told.
    const parent = repliedTo(focal.post)
    const repliesToRoot = Boolean(ownRoot && ownRoot.id !== focal.post.id && parent === ownRoot.id)
    const items: Item[] = repliesToRoot && ownRoot ? [toItem(ownRoot, users, included, reasons)] : []
    const gap = isSelfReply(focal.post) && parent && !repliesToRoot ? parent : null
    if (gap || (!root && focal.post.id !== rootId)) reasons.push('thread_gap')
    items.push(gap ? { ...focalItem, missingParentId: gap } : focalItem)
    return done(items, reasons, kindOf(items))
  }
  users.push(...(conv.data.includes?.users ?? []))
  included.push(...(conv.data.includes?.posts ?? conv.data.includes?.tweets ?? []))
  if (conv.data.meta?.next_token) reasons.push('thread_truncated_by_limit')

  // Candidates: the author's posts in this conversation that reply to the author (self-replies).
  const byId = new Map<string, ApiPost>()
  for (const p of [...(conv.data.data ?? []), focal.post]) {
    if (p.author_id === author && p.id !== rootId) byId.set(p.id, p)
  }
  const selfReplies = [...byId.values()].filter(isSelfReply)
  const byTime = (a: ApiPost, b: ApiPost) =>
    (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id)

  // Where the thread starts: walk up from the linked post through the author's self-replies. If that reaches the
  // author's own root, the thread is the root's chain. If it stops at the author's reply to someone else (a side
  // chain, or a thread under another author's root), the thread starts there. Other authors' posts are never emitted.
  let top = focal.post
  let startGap: string | null = null
  let cycle = false
  // A reply to the author with no replied_to reference: its parent, and so the start, is unknown.
  const startUnknown = focal.post.in_reply_to_user_id === author && !repliedTo(focal.post)
  if (startUnknown) reasons.push('thread_gap')
  {
    const seen = new Set<string>([top.id])
    for (;;) {
      const parentId = repliedTo(top)
      if (!isSelfReply(top) || !parentId) break
      if (ownRoot && parentId === ownRoot.id) {
        top = ownRoot
        break
      }
      const parent = byId.get(parentId)
      if (!parent) {
        startGap = parentId
        break
      }
      if (seen.has(parent.id)) {
        // The replies form a cycle, so the real start is missing.
        reasons.push('thread_gap')
        cycle = true
        break
      }
      seen.add(parent.id)
      top = parent
    }
  }
  let start: ApiPost | null
  if (ownRoot && ownRoot.id === focal.post.id && startGap) {
    // No conversation_id, so the linked post stood in as the root, but it replies to a post we don't have.
    start = focal.post
  } else if (ownRoot && (top.id === ownRoot.id || startGap || cycle || startUnknown)) {
    // The linked post belongs under the author's root (or can't be placed); a missing parent is found as a gap
    // below. Known limit: if the missing parent was the first post of a side chain, this shows the root's chain.
    start = ownRoot
    startGap = null
  } else if (!root && startGap) {
    // The root couldn't be retrieved and the chain runs into it: the start is missing.
    start = null
  } else {
    start = top
  }

  const items: Item[] = []
  const placed = new Set<string>()
  let last: ApiPost | null = null
  const place = (p: ApiPost, missingParentId: string | null = null) => {
    const item = p.id === focal.post.id ? focalItem : toItem(p, users, included, reasons)
    items.push(missingParentId ? { ...item, missingParentId } : item)
    placed.add(p.id)
    last = p
  }
  // Self-replies by parent, oldest first, built once so assembly stays linear in the number of posts.
  const children = new Map<string, ApiPost[]>()
  for (const p of [...selfReplies].sort(byTime)) {
    const parent = repliedTo(p)
    if (parent) children.set(parent, [...(children.get(parent) ?? []), p])
  }
  // Follow the earliest self-reply at each step from a post already placed.
  const walkFrom = (id: string) => {
    let cursor = id
    for (;;) {
      const next = children.get(cursor)?.find((p) => !placed.has(p.id))
      if (!next) return
      place(next)
      cursor = next.id
    }
  }

  if (start) {
    if (startGap) reasons.push('thread_gap')
    place(start, startGap)
    walkFrom(start.id)
  } else {
    reasons.push('thread_gap')
  }

  // Self-replies not reached yet, oldest first. A placed parent means the author branched. A parent that was
  // retrieved (or is the retrieved root) but isn't in this thread puts the post on another chain, out of scope. A
  // parent that wasn't retrieved at all is a gap.
  const otherChain = new Set<string>()
  const sideStart = start !== null && start.id !== rootId
  for (const p of [...selfReplies].sort(byTime)) {
    if (placed.has(p.id)) continue
    const parent = repliedTo(p)
    if (!parent) continue
    if (placed.has(parent)) {
      reasons.push('thread_branched')
      place(p)
    } else if (otherChain.has(parent) || byId.has(parent) || (parent === rootId && (root !== null || sideStart))) {
      otherChain.add(p.id)
      continue
    } else if (sideStart) {
      // On a side chain, a post whose parent wasn't retrieved can't be tied to this chain or ruled out of it: leave
      // it out, but say so (it may be a missing part of this thread).
      reasons.push('thread_post_unplaced')
      otherChain.add(p.id)
      continue
    } else {
      reasons.push('thread_gap')
      place(p, parent)
    }
    walkFrom(p.id)
  }
  if (!placed.has(focal.post.id)) {
    reasons.push('thread_gap')
    place(focal.post)
  }

  // The tail (posts after the last one found) can't be proven from search. Only the author's n/n marker closes it.
  if (!reasons.includes('thread_truncated_by_limit')) {
    const lastPost = last as ApiPost | null
    const lastText = lastPost ? (lastPost.note_post?.text ?? lastPost.text).trim() : ''
    const m = END_MARKER.exec(lastText)
    const closed = m && m[1] === m[2] && Number(m[2]) === items.length
    if (!closed) reasons.push('thread_tail_unverified')
  }
  return done(items, reasons, kindOf(items))
}
