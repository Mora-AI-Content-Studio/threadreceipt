# Thread assembly as one pass over the reply graph (design for ticket 02)

## Why

`packages/core/src/ingest.ts` assembles threads by walking up from the linked post, then patching cases (side chains,
cycles, missing references, missing conversation_id, orphans). Three rounds of patches left three known bugs
(`docs/STATUS.md`, "Thread assembly: open findings"), one a false complete. Every one comes from guessing which chain a
post with a missing parent belongs to.

## Inputs (unchanged)

Linked post F by author A; root R = F.conversation_id (looked up, may fail); one to four search pages S of A's posts in
the conversation; `includes`. At most 2 + 4 requests today.

## Model

Nodes: A's posts we hold (S ∪ {F} ∪ {R if by A}). For each node p, one outgoing edge, classified once:

| p is | Edge |
|---|---|
| R, or not a reply | none (p is a **root head**) |
| a reply to another account | none (p is a **side head**: the start of a chain under someone else's post) |
| a reply to A with `replied_to` = q, q held | **resolved** p → q |
| a reply to A with `replied_to` = q, q not held | **missing** (q) |
| a reply to A with no `replied_to` | **unknown** |
| part of a cycle | **cycle** |

**New: resolve before guessing.** For up to two missing parents (closest to F first), call `lookup(q)`. A found q
joins the graph and its own edge is classified; a failed lookup leaves the edge missing. This adds at most 2 requests
(bound becomes 2 + 4 + 2) and is metered like every other call.

## Deriving the thread

1. Walk up from F through resolved edges to its **top**. The top is a root head, a side head, or an unresolved edge
   (missing, unknown, cycle).
2. **Start**: the top if it is a head. If the top's edge is unresolved, the start is unknown: emit from the top post
   with a "not retrieved" marker for the missing parent and add `thread_gap` (partial). Never prepend R or anything
   else not proven to be on F's chain (fixes finding 2).
3. **Items**: the start and its descendants through resolved edges, depth first, oldest child first. A node with more
   than one child adds `thread_branched` (unknown), as today.
4. **Every other node with an unresolved edge** (an orphan whose chain can't be proven): never emitted. It adds
   `thread_post_unplaced` (unknown) when it could belong to F's tree: its missing parent is not proven to be on another
   chain (fixes finding 3: the side-chain orphan is no longer placed in the main thread).
5. **Unknown and cycle edges on F's upward chain** add `thread_gap` (partial) and stop the walk, so a self-reply with no
   reference above F can never yield `complete` (fixes finding 1).
6. Tail, truncation and search-failure reasons unchanged (`thread_tail_unverified`, `thread_truncated_by_limit`,
   `thread_continuation_unverified`).

## Expected fixture changes (to be justified per case)

- T03 (main thread, t13 replies to missing t12, link = root): today `partial` with t13 placed after a gap marker. With
  lookups, the recording has no t12 lookup, so the edge stays missing and t13 is an orphan: items [10, 11],
  `thread_post_unplaced` + `thread_tail_unverified`, status `unknown`. Open question for review: keep placing a
  root-thread orphan as a gap (partial) when F's start is A's own root, or treat it as unplaced (unknown)? Both are
  not-complete; the second never shows a post whose chain is unproven.
- Any fixture whose status changes is listed with its reason in the commit; none may become `complete`.

## Tests

- The three STATUS findings as fixtures T22–T24, plus a lookup-resolves-parent case and a lookup-fails case.
- A property test over generated graphs: `complete` only when every edge reachable from the start is resolved and the
  tail is closed; no emitted post is off F's proven chain.

## Review (fresh Opus, 2026-12-10): approve with changes, all taken

1. Missing conversation_id: the linked post is a head only if it is not a reply; add `thread_continuation_unverified`.
2. Cycles: the walk breaks the cycle at the edge that closes it; the linked post is always emitted.
3. A lookup resolves an edge only if the post has the requested id, the author's id and the conversation's id.
4. Never look up an id already tried (the root included); the linked post's chain first, then orphans, oldest first.
5. Search results deduplicated by id (no false `thread_branched`).
6. Scope: **the start's tree**, branches included. The invariant reads "never emit a post outside the linked post's
   top and its descendants".
7. Steps 2 and 5 merged: the start's own edge decides `thread_gap`.
8. Property test against a generated truth with damaged views (`packages/core/test/thread-property.test.ts`).

T03 answer taken: an orphan is never emitted (`unknown`), so the site's gap sample moved to T31 (link below the gap).

## Found by the property test (seed 13)

A numbered thread (1/4 to 4/4) plus an unnumbered reply the author added under the root, which search missed.
Nothing points to the missed post, so no graph can detect it, and the closing 4/4 made the result complete. The old
code did the same. Decision (advisor, consistent with T07 counting unnumbered replies as thread content): a thread
built from search is never complete; the closing n/n gives `thread_replies_unverified` (unknown). Ticket 07 looks
at reply counts as a way back.

## Diff review (fresh Opus, 9c6960d): no critical or high

It also showed the property test can fail: the old guessing, put back in a copy, failed at seed 5. Taken: the test
asserts thread scope is never complete and its damage model now covers impostor lookups (another author or
conversation), other accounts in search, a missing conversation_id, failed search and an unread next_token, which
found one more gap (seed 270: without a conversation, a lookup from another conversation was accepted; now no lookups
run without one). Reason texts made true for cycles and missing references (`thread_start_unknown`) and for a
missing conversation (`thread_conversation_unknown`); truncation text names the likely missing end; the n/n check
reads the newest post; search results must match the conversation exactly. Left as is: inconsistent reply data
falls to the safe side by design.
