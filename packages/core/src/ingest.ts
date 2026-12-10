// The deep module: one call from a link (or pasted text) to a result that always carries a status.
//
//   url ─▶ parseXUrl ─▶ source.lookup(id) ─▶ classify ─┬─▶ unavailable (reason)
//                                                     └─▶ focal post ─▶ [thread scope] lookup(root) + conversation()
//                                                                        ─▶ self-reply chain ─▶ items + reasons
//   reasons ─▶ statusFor() ─▶ IngestResult
import { type ApiPost, type ApiUser, LookupBody, problemKind, SearchBody } from './api.ts'
import { InputError } from './errors.ts'
import { parseXUrl } from './identity.ts'
import { paragraphs, repliedTo, toItem } from './posts.ts'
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
  const kindOf = (items: Item[]) => (focal.post.article ? 'article' : items.length > 1 ? 'thread' : 'post')

  if ((focal.post.edit_history_post_ids?.length ?? 0) > 1) hints.push('edited')
  if (scope === 'post') {
    const inThread =
      (focal.post.conversation_id && focal.post.conversation_id !== focal.post.id) ||
      focal.post.in_reply_to_user_id === focal.post.author_id
    if (inThread) hints.push('in_thread')
    return done([focalItem], reasons, kindOf([focalItem]))
  }

  // Thread scope: the author's self-reply chain from the conversation root.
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

  requests++
  const convRes = await xs.conversation(rootId, handle)
  const conv = convRes.status === 200 ? SearchBody.safeParse(convRes.body) : null
  if (!conv?.success) {
    reasons.push('thread_continuation_unverified')
    const ownRoot = root && root.author_id === author && root.id !== focal.post.id
    const items = ownRoot && root ? [toItem(root, users, included, reasons), focalItem] : [focalItem]
    if (!root) reasons.push('thread_gap')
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
  const selfReplies = [...byId.values()].filter((p) => p.in_reply_to_user_id === author && repliedTo(p))

  // Where the author's thread starts. Usually the conversation root. When the root is someone else's post, the
  // thread starts at the author's own post that replied to someone else; the other author's posts are never emitted.
  let start: ApiPost | null = null
  let startGap: string | null = null
  if (root && root.author_id === author) {
    start = root
  } else if (root) {
    let cur = focal.post
    for (;;) {
      const parentId = repliedTo(cur)
      if (cur.in_reply_to_user_id !== author || !parentId) break
      const parent = byId.get(parentId)
      if (!parent) {
        startGap = parentId
        break
      }
      cur = parent
    }
    start = cur
  }

  // Walk the chain from the start, taking the earliest self-reply at each step.
  const chain: ApiPost[] = []
  const placed = new Set<string>()
  if (start) {
    chain.push(start)
    placed.add(start.id)
  } else {
    reasons.push('thread_gap')
  }
  if (startGap) reasons.push('thread_gap')
  let cursor = start?.id ?? rootId
  for (;;) {
    const next = selfReplies
      .filter((p) => repliedTo(p) === cursor && !placed.has(p.id))
      .sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id))[0]
    if (!next) break
    chain.push(next)
    placed.add(next.id)
    cursor = next.id
  }

  // Self-replies that couldn't be reached from the root: their parent is missing.
  const orphans = selfReplies
    .filter((p) => !placed.has(p.id))
    .sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id))
  const items: Item[] = chain.map((p) => (p.id === focal.post.id ? focalItem : toItem(p, users, included, reasons)))
  if (startGap && items[0]) items[0] = { ...items[0], missingParentId: startGap }
  for (const p of orphans) {
    const parent = repliedTo(p)
    if (parent && !placed.has(parent)) {
      reasons.push('thread_gap')
      const item = p.id === focal.post.id ? focalItem : toItem(p, users, included, reasons)
      items.push({ ...item, missingParentId: parent })
    } else {
      // Branch: a second self-reply to a post already in the chain. Kept, in time order, and flagged.
      reasons.push('thread_branched')
      items.push(p.id === focal.post.id ? focalItem : toItem(p, users, included, reasons))
    }
    placed.add(p.id)
  }
  if (!items.some((i) => i.id === focal.post.id)) {
    items.push(focalItem)
    reasons.push('thread_gap')
  }
  // The tail (posts after the last one found) can't be proven from search. Only the author's n/n marker closes it.
  if (!reasons.includes('thread_truncated_by_limit')) {
    const last = chain[chain.length - 1]
    const lastText = last ? (last.note_post?.text ?? last.text).trim() : ''
    const m = END_MARKER.exec(lastText)
    const closed = m && m[1] === m[2] && Number(m[2]) === items.length
    if (!closed) reasons.push('thread_tail_unverified')
  }
  return done(items, reasons, kindOf(items))
}
