// Property test for thread assembly (design review, change 8). Each run builds a true reply graph, then derives what
// the API would show: search drops posts, references get stripped, a cycle is injected, a post repeats across pages,
// parent lookups fail. The checks compare the result with the truth, never with the algorithm's own labels:
//   - thread scope is never complete (ADR 0002, 2026-12-10: search can miss a post nothing points to);
//   - every emitted post is by the author and on the linked post's true thread, and the linked post is emitted;
//   - every emitted post's text is byte-equal to its source, so an impostor from a bad lookup can't slip in.
// Damage: dropped search results, stripped references, cycles (self-loops included), duplicates across pages,
// another account's posts in search, lookups returning another author or another conversation, a missing
// conversation_id on the linked post, a failed search, and a next_token left over (unread pages).
import { describe, expect, it } from 'vitest'
import { blockText, ingest, recordedSource } from '../src/index.ts'

const A = { id: '2400000000000000001', name: 'Ada Example', username: 'ada_example' }
const B = { id: '2400000000000000002', name: 'Ben Sample', username: 'ben_sample' }
const users = { users: [A, B] }

type P = {
  id: string
  text: string
  author_id: string
  conversation_id: string
  created_at: string
  edit_history_post_ids: string[]
  referenced_posts?: { type: 'replied_to'; id: string }[]
  in_reply_to_user_id?: string
}

// Small seeded generator (mulberry32), so a failure names a reproducible seed.
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function world(seed: number) {
  const r = rng(seed)
  const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)] as T
  let n = 0
  const nextId = () => `20700000000000${String(seed % 1000).padStart(3, '0')}${String(n++).padStart(2, '0')}`
  const root = nextId()
  const posts = new Map<string, P>()
  const parent = new Map<string, string>() // true self-reply parent, author A only
  const mk = (author: typeof A, replyTo: string | null, replyToUser: typeof A | null, text: string): P => {
    const p: P = {
      id: nextId(),
      text,
      author_id: author.id,
      conversation_id: root,
      created_at: new Date(Date.UTC(2026, 10, 20, 10, n)).toISOString(),
      edit_history_post_ids: [],
      ...(replyTo ? { referenced_posts: [{ type: 'replied_to' as const, id: replyTo }] } : {}),
      ...(replyToUser ? { in_reply_to_user_id: replyToUser.id } : {}),
    }
    p.edit_history_post_ids = [p.id]
    posts.set(p.id, p)
    if (author === A && replyTo && replyToUser === A) parent.set(p.id, replyTo)
    return p
  }
  const rootPost: P = {
    id: root,
    text: 'Thread start.',
    author_id: A.id,
    conversation_id: root,
    created_at: '2026-11-20T09:00:00.000Z',
    edit_history_post_ids: [root],
  }
  posts.set(root, rootPost)
  // Main chain, optionally numbered so the n/n marker can close the tail.
  const len = 1 + Math.floor(r() * 6)
  const numbered = r() < 0.5
  const main = [root]
  for (let i = 1; i < len; i++) {
    const text = numbered ? `Note ${i + 1}/${len}` : `Note ${i + 1}.`
    main.push(mk(A, main[i - 1] as string, A, text).id)
  }
  if (numbered) rootPost.text = `Thread start. 1/${len}`
  // Sometimes a branch off a main post.
  if (r() < 0.3) mk(A, pick(main), A, 'A branch.')
  // Sometimes a side chain: Ben replies, Ada answers Ben, then replies to herself.
  if (r() < 0.5) {
    const b = mk(B, pick(main), A, 'Ben asks.')
    let s = mk(A, b.id, B, 'Ada answers Ben.')
    for (let k = 0; k < Math.floor(r() * 3); k++) s = mk(A, s.id, A, `Side ${k + 1}.`)
  }
  return { r, pick, root, posts, parent }
}

function trueTop(id: string, w: ReturnType<typeof world>) {
  let cur = id
  while (w.parent.has(cur)) cur = w.parent.get(cur) as string
  return cur
}
function trueThread(focal: string, w: ReturnType<typeof world>) {
  const top = trueTop(focal, w)
  return new Set([...w.posts.values()].filter((p) => p.author_id === A.id && trueTop(p.id, w) === top).map((p) => p.id))
}

async function trial(seed: number) {
  const w = world(seed)
  const { r, pick, root, posts } = w
  const adas = [...posts.values()].filter((p) => p.author_id === A.id)
  const focal = pick(adas)
  const truth = trueThread(focal.id, w)

  // The observed view: copies, so damage doesn't change the truth.
  const seen = new Map([...posts].map(([k, p]) => [k, structuredClone(p)]))
  const damagedIds = new Set<string>()
  const selfReplies = adas.filter((p) => w.parent.has(p.id))
  if (selfReplies.length && r() < 0.15) {
    const v = seen.get(pick(selfReplies).id) as P
    delete v.referenced_posts
    damagedIds.add(v.id)
  }
  if (selfReplies.length && r() < 0.15) {
    // Point a self-reply at one of its own descendants (or itself), making a cycle.
    const x = pick(selfReplies)
    const below = adas.filter((p) => {
      let c = p.id
      while (w.parent.has(c)) {
        if (c === x.id) return true
        c = w.parent.get(c) as string
      }
      return c === x.id
    })
    const v = seen.get(x.id) as P
    v.referenced_posts = [{ type: 'replied_to', id: pick(below).id }]
    damagedIds.add(v.id)
  }
  const ok = (p: P) => ({ status: 200, body: { data: p, includes: users } })
  const lookups: Record<string, { status: number; body: unknown }> = {}
  const linked = seen.get(focal.id) as P
  if (r() < 0.05) delete (linked as Partial<P>).conversation_id
  lookups[focal.id] = ok(linked)
  if (r() < 0.9) lookups[root] = ok(seen.get(root) as P)
  // Search: the author's replies (never the root), some dropped; a dropped one is sometimes still found by lookup.
  const found: P[] = []
  for (const p of seen.values()) {
    if (p.id === root) continue
    // Search is from:author, but another account's post in the results must still be ignored.
    if (p.author_id !== A.id) {
      if (r() < 0.3) found.push(p)
      continue
    }
    if (p.id !== focal.id && r() < 0.25) {
      const roll = r()
      // A dropped post: sometimes a lookup finds it, sometimes the lookup returns an impostor with the same id.
      if (roll < 0.4) lookups[p.id] = ok(p)
      else if (roll < 0.55) lookups[p.id] = ok({ ...p, author_id: B.id, text: 'IMPOSTOR (author)' })
      else if (roll < 0.7) lookups[p.id] = ok({ ...p, conversation_id: '1', text: 'IMPOSTOR (conversation)' })
      continue
    }
    found.push(p)
  }
  found.reverse()
  // Damage counts only when the damaged post is in what search returned.
  const damaged = found.some((p) => damagedIds.has(p.id))
  const half = Math.ceil(found.length / 2)
  const failed = r() < 0.05
  const leftover = r() < 0.05
  const pages = failed
    ? [{ status: 503, body: { title: 'Service Unavailable' } }]
    : r() < 0.3 && found.length > 1
      ? [
          { status: 200, body: { data: found.slice(0, half), includes: users, meta: { next_token: 'p2' } } },
          // The last post of page one repeats on page two.
          { status: 200, body: { data: found.slice(half - 1), includes: users, meta: {} } },
        ]
      : [{ status: 200, body: found.length ? { data: found, includes: users, meta: {} } : { meta: {} } }]
  // A next_token on the last page the recording holds: the next page can't be read.
  const lastPage = pages.at(-1)
  if (leftover && !failed && lastPage) (lastPage.body as { meta: Record<string, string> }).meta.next_token = 'unread'

  const result = await ingest(
    { url: `https://x.com/ada_example/status/${focal.id}` },
    { scope: 'thread', source: recordedSource({ lookups, conversation: pages }, { trust: 'fixture' }) },
  )
  return { result, focal, truth, damaged, posts, failed, leftover }
}

describe('thread assembly holds its invariants over generated reply graphs', () => {
  it('500 seeds', async () => {
    let closedByNumbering = 0
    const reached = { damaged: 0, failed: 0, leftover: 0 }
    for (let seed = 1; seed <= 500; seed++) {
      const { result, focal, truth, damaged, posts, failed, leftover } = await trial(seed)
      if (damaged) reached.damaged++
      if (failed) reached.failed++
      if (leftover) reached.leftover++
      const ids = result.items.map((i) => i.id)
      const at = `seed ${seed}`
      expect(ids, at).toContain(focal.id)
      for (const item of result.items) {
        expect(item.author.handle, at).toBe('ada_example')
        expect(truth.has(item.id), `${at}: ${item.id} is off the linked post's thread`).toBe(true)
        expect(item.blocks.map(blockText).join('\n\n'), at).toBe(posts.get(item.id)?.text)
      }
      if (result.reasons.includes('thread_replies_unverified')) closedByNumbering++
      expect(result.status, `${at}: a thread built from search is never complete`).not.toBe('complete')
      if (failed) expect(result.reasons, at).toContain('thread_continuation_unverified')
      if (leftover && !failed) expect(result.reasons, at).toContain('thread_continuation_unverified')
    }
    // Each kind of damage must actually occur, or its check proves nothing.
    expect(reached.damaged).toBeGreaterThan(20)
    expect(reached.failed).toBeGreaterThan(5)
    expect(reached.leftover).toBeGreaterThan(5)
    // A thread built from search is never complete (seed 13 found a missed unnumbered reply behind a closing 4/4).
    // The generator must still reach that closest-to-complete case often, or the checks above prove little.
    expect(closedByNumbering).toBeGreaterThan(20)
  })
})
