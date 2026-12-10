# 0002. Document model and status

Status: accepted for the local fixture slice, 2026-12-09; amended after the cold review (see the end). Launch depends
on the capped X API test.

## Context

Every audited tool can present a partial result as whole (`audit/feature-matrix.csv`). The best partial attempts
are x-reader's four-valued receipt (no structural accounting) and x-to-md's block warnings (no overall status). Our
reason to exist is that the output itself says what was and wasn't retrieved.

## Decision

A result is one versioned JSON document. Markdown is rendered from it and never built separately.

```
IngestResult {
  schemaVersion: 1
  source:   { platform: "x", requestedUrl, canonicalUrl, id, kind: "post" | "thread" | "article" }
  scope:    { requested: "post" | "thread", observed: same }
  items:    [ { id, url, author: { id, handle, name }, createdAt, role: "focal" | "thread", parentId?, blocks[] } ]
  blocks:   paragraph | heading(level) | list(ordered, depth) | quote | code(lang?) | media(ref, alt?)
            | embed(postId) | divider | unknown(type)          -- unknown blocks are kept and listed, never dropped
  coverage: { status, reasons[], expected?, received?, missing[] }
  provenance: { source: "x-api" | "import-api-json" | "user-text", fetchedAt, requests, estimatedCostUsd }
}
```

Status, in order of precedence:

| Status | Meaning | Allowed when |
|---|---|---|
| `unavailable` | Nothing in scope was retrieved | Deleted, protected, not found, no access, quota used |
| `user_supplied` | Text came from the user, not from X | Pasted text. Never upgraded to complete |
| `partial` | Something in scope is known to be missing | Unknown blocks, missing media text, thread gap, truncated text, structure unavailable |
| `unknown` | Completeness can't be determined | For example, when thread search is unavailable to the key or a search page is cut off, so later posts can't be checked |
| `complete` | Every expected element in scope is present | A live official-API response (or a test fixture standing in for one), every check passed. Never for imports, pasted text or articles in v1 |

Every non-complete status carries machine-readable `reasons` (for example `thread_continuation_unverified`,
`unknown_block`, `article_structure_unavailable`, `note_tweet_missing`, `not_found`, `protected`, `quota_exhausted`).

The Markdown starts with YAML frontmatter holding the status, the reasons and the source. It is always the first bytes
of the output, so no source text can come before it or imitate it. Every line of source text is rendered inside a
blockquote, with our attribution heading and permalink outside it, so a post can't add top-level headings,
frontmatter or a fake attribution line. Bidi control characters are shown as `[U+202E]` rather than applied. The JSON
keeps source text unmodified. (Eng review A2, replaced by cold review finding 7.)

Reason codes are one exported `as const` list in the core. The site maps each to copy through an exhaustive switch,
and the CLI's `--help` prints the list. (Eng review A3.)

## Consequences

- See the amendments below for the thread rule.
- `complete` is rare by design. The eval reports coverage next to false-complete rate so that
  "unknown everywhere" can't pass as success.
- Adding a status or reason is a schema change; bump `schemaVersion` on any breaking change.

## Amendments after the cold review (2026-12-09, `docs/reviews/2026-12-09-cold-review.md`)

- **Default scope is one post.** A single lookup is authoritative, so a post can be `complete`. Thread scope is
  opt-in. When a post is part of a thread, the hint `in_thread` says so without changing the status.
- **Threads.** The chain is the author's self-replies (`in_reply_to_user_id` equals the author), walked from the root,
  earliest reply first. A self-reply whose parent is missing gives `thread_gap` (partial). A second self-reply at
  the same point gives `thread_branched` (unknown). A `next_token` gives `thread_truncated_by_limit` (partial).
  Posts after the last one found can't be proven from search, so `thread_tail_unverified` (unknown) applies unless
  the author's own `n/n` marker on the last post matches the number of posts retrieved. The author's replies to
  other people are outside the thread.
- **Quotes** are in scope: a quoted post that can't be retrieved gives `quoted_post_unavailable` (partial).
- **Polls** aren't rendered and give `poll_not_included` (partial). Edited posts get the hint `edited`.
- **Imports** are capped at `unknown` with `import_unverified`. Fixtures in tests use a `fixture` trust level that
  stands in for live responses; that level isn't reachable from the CLI or the site.
- **Articles** can't be `complete` in v1: plain text gives `article_structure_unavailable` (partial) and
  `article_text_unverified` (unknown) until the keyed test sets a positive check.
- **`/i/article/` links** carry no post ID and the official API has no article read endpoint, so they return
  `unavailable` with `article_link_needs_post_url` and the steps to get the post link.
- The long-post field is `note_post` (OpenAPI 2.175); its absence on a truncated text gives `text_truncated`.
- **Code review amendments (2026-12-09).** Media, empty text and reposts are `partial` (`media_not_included`,
  `text_missing`, `repost_not_expanded`). Quoted posts get the same checks as the linked post. Any text ending in
  `…` without `note_post` is `text_truncated`. A known missing parent after a failed search is `thread_gap`, not only
  `unknown`. Every line break is normalised before quoting, and display names are escaped.
- **Thread start (code review round 2, 2026-12-09).** The thread is the linked post's own chain: walk up through
  the author's self-replies; if that reaches the author's root, use the root's chain, otherwise start at the author's
  reply to someone else. Posts on other chains are out of scope. When search fails, the root is shown only if the
  linked post replies to it directly. A reply to the author with no `replied_to`, a cycle, or a missing
  `conversation_id` gives `thread_gap`. Known limit: when a side chain's first post is missing, the root's chain is
  shown with a gap marker (partial), because telling the two apart would need a fourth request.

## Amendment: thread assembly as one graph pass; threads are never complete (2026-12-10)

Founder approved a rewrite past the repair limit (`.scratch/launch-ready/`, ticket 02); design and its Opus review
in `.scratch/launch-ready/thread-design.md`.

- **Scope.** The thread is the linked post's top (walking up through resolved self-replies) and everything below it
  through resolved self-replies, branches included (`thread_branched`). A post outside it is never shown. One whose
  own chain ends at a missing or unknown parent, or a cycle, could belong, so it gives `thread_post_unplaced`
  (unknown). One whose chain ends at a head (the root, or the author's reply to someone else) is on another chain.
- **Gaps.** An unresolved edge above the linked post gives `thread_gap` (partial), with a "not retrieved" marker
  when the missing parent's id is known. Nothing is placed after a gap by guesswork.
- **Parent lookups.** Up to `MAX_PARENT_LOOKUPS` (2) lookups of a missing parent, the linked post's chain first. A
  result counts only if it has the requested id, the author's id and the conversation's id.
- **Never complete from search.** Search can miss a post nothing else points to, such as an unnumbered reply the
  author added elsewhere in the thread (found by the property test, seed 13; the old code gave the same false
  complete). The author's `n/n` on the last post now gives `thread_replies_unverified` (unknown) instead of
  `complete`; without it, `thread_tail_unverified` as before. Thread scope therefore never shows Complete. Post
  scope is unchanged. Reversible if a stronger signal appears (ticket 07: per-post reply counts).
- **Accurate reasons (diff review, 2026-12-10).** A missing parent is `thread_gap` (partial). A reply with no
  reference, or a loop, is `thread_start_unknown` (unknown): nothing is proven missing, but the start can't be told.
  No author or `conversation_id` is `thread_conversation_unknown` (unknown), and then no parent lookups run, because
  a lookup's conversation can't be checked. A search result must match a known conversation exactly, like a lookup.
  The n/n check reads the newest post shown, not the last one visited.
