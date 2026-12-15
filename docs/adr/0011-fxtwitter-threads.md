# 0011: Threads through FxTwitter, with no X token

Date: 2026-12-14. Status: accepted (founder's go, 2026-12-14: "no X token is fine, we already do this with
FxTwitter"; design reviewed by a fresh Opus reviewer the same day, approved with changes, all taken below).
Implements the "phase 2" that ADR 0010 point 2 left open, and changes one part of that point (point 6).

## Context

- Since ADR 0010, posts and articles need no X token, but a thread still does (`thread_needs_x_token`). On the site
  every thread goes to the metered X fallback, so threads spend the budget.
- FxTwitter's `GET https://api.fxtwitter.com/2/thread/{id}` returns `{ code, status, thread, author }`. `thread` is
  the author's chain around the linked post, oldest first. Each entry carries `replying_to` (`screen_name`, `status`)
  or `null`; in the sample capture the first entry's is `null`.
- Checked 2026-12-14, free (scratchpad script, official side from `artifacts/live-raw/`): for the live-audit threads
  T1, T2, M1 and M2 (12, 5, 5 and 5 posts) the endpoint returned every post the official search returned, 27 of 27,
  in the same order, including two mid-thread links.
- How FxTwitter builds it (FxEmbed at 0b30afb, `packages/atmosphere/src/providers/twitter/conversation.ts`,
  `constructTwitterThread` and helpers). It reads X's conversation view (`TweetDetail`) through its logged-in account
  proxy and walks the author's next and previous posts. Ways it comes back short without saying so:
  - no conversation view: `code: 200` with `thread: null`;
  - a failed cursor request stops the walk (a missing head or tail); its upward paging is also faulty, so the start
    can be cut;
  - a post it can't build is dropped from the list;
  - it follows one branch at each fork, so a branch is never reported;
  - tombstones stand in for deleted or withheld posts, whoever wrote them;
  - `replying_to` is `null` whenever the target's screen name is missing, even for a reply (`processor.ts`).

## Decision

1. **Source.** `fxTwitterSource.conversation(id)` calls `/2/thread/{id}`, one request, no pages, raw JSON tagged
   `fxtwitter`. The core calls it with the id of the post it shows (the original, for a repost link). Recordings hold
   it as `conversation` with `shape: 'fxtwitter'`.
2. **Checks before use.** The response is untrusted. It counts as "no thread" (point 5) unless: `thread` is an array;
   `status.id` is the requested id; the linked post is in `thread`; that entry's author is the author of the post the
   core already read (never the response's top-level `author`). Duplicate ids are kept once; at most
   `MAX_FX_THREAD_ENTRIES` entries are read.
3. **Mapping** (`fromFxThread` in `fx.ts`, the only reader of the raw JSON). Tombstones are set aside before mapping.
   Each other entry is mapped with the single-post code; quoted posts go to the included posts only. Reply edges are
   decided by id first:
   - a `replying_to.status` held among the author's entries is a reply to the author, whatever the screen name says
     (a renamed handle);
   - one not held, whose screen name is the author's, is a reply to the author with a missing parent;
   - one not held with no screen name is an edge we can't read (shown, never dropped);
   - one whose screen name is another account's is a reply to someone else (that account's id if FxTwitter returned
     one of its posts, otherwise a placeholder that is never an author id);
   - `null` on the raw first entry of the list is the start; anywhere else, including after a tombstone or an entry
     that didn't map, it is an edge we can't read. When the single-post read says the linked post replies to the
     author and the thread copy lost that edge, the single-post edge is kept.
4. **Assembly.** The official path's reply-graph walk, with these differences:
   - nodes are the shown post plus the author's mapped entries; nothing else enters;
   - no parent lookups in this version: a missing parent is usually deleted or withheld, so a lookup would mostly
     fail, and the walk already reports it. (Optional later: up to `MAX_PARENT_LOOKUPS` lookups of the start's direct
     parent only, counted only when the author matches.)
   - every author entry is on the linked post's chain by FxTwitter's construction, so none is hidden silently. After
     the walk from the start, each author chain not yet shown is shown after it, in time order, marked
     `missingParentId` when its parent is missing (reason `thread_gap`) or with `thread_start_unknown` when its edge
     can't be read. A chain that starts at a head (the author's own root, or a reply to someone else) is shown when
     the linked post's chain broke, or reached a head that isn't proven (a reply only to a screen name FxTwitter
     returned no post of), with `thread_start_unknown`; when that chain reached a proven head (the author's own root,
     or a reply to an account FxTwitter returned a post of), the other chain is a separate one (ADR 0002), left out
     with `thread_post_unplaced`. Second diff review (de190df, approve): this proof rule and fixtures F36 to F38.
   - no `thread_conversation_unknown`, no end-marker rule and no `thread_tail_unverified`: those describe X search.
     Instead every such result carries `thread_unrolled_by_third_party` (unknown): "The thread was put together by
     FxTwitter from X's conversation view. It follows one branch and can stop early or leave posts out without
     saying so, so posts may be missing."
   - a tombstone an author entry points at is a missing parent (`thread_gap`); one nothing points at adds nothing
     beyond that reason, since it may be another account's reply.
   The ADR 0010 cap still holds (`third_party_unverified`): a thread is never better than `unknown`.
5. **No thread from FxTwitter** (a failed check, `thread: null`, an error or an unrecognised shape). With a fallback
   source the whole read goes to X search, as for a doubtful post; the signal is internal, not a reason code, so no
   FxTwitter reason leaks into the X result. Without a fallback the result is the linked post with
   `thread_needs_x_token`: "Only the linked post was read. FxTwitter didn't return the thread; reading it through the
   official X API needs an X API token."
6. **Order (changes ADR 0010 point 2).** A thread tries FxTwitter first for everyone; the official search is the
   fallback. Before, a token sent a thread to X from the start. A token user gives up branch detection on this path
   (FxTwitter follows one branch); `--source x` keeps the official path.
7. **The site.** Free reads never wait on the budget: when the budget can't hold a conversion, the site reads through
   FxTwitter with no fallback (as ADR 0010 point 9 already intended), and when the fallback is refused part-way, the
   site reads again through FxTwitter alone and returns that result instead of "budget used".
8. **Changing text.** `thread_post_unplaced` loses its mention of X search ("it replies to a post that wasn't
   returned"), since the official path is not the only one any more.

Diff review (fresh Opus reviewer, 2026-12-14): request changes; the three findings on hidden or mislabelled posts
(a broken chain under another account's post, a deleted first post, a reference with no screen name) and the
separate-root case are fixed above, with fixtures F30 to F35. Known limit: at most `MAX_FX_THREAD_ENTRIES` (200)
entries are read; a longer thread is cut, which `thread_unrolled_by_third_party` already allows for.

## Consequences

- Threads work with no account, key or spend: CLI, plugin, local and hosted MCP, the link swap and the site.
- Threads depend on FxTwitter's logged-in account proxy, which it can lose sooner than its single-post reads. The X
  fallback and `thread_needs_x_token` cover that.
- One new reason code; the site's receipt labels, the skill text and the READMEs change with it.
- Fixtures first (F11 onward): a whole thread; a mid-thread link; a thread under another account's post; a renamed
  handle; a later entry with `replying_to: null`; a repost link; the linked post missing from `thread` and a
  `status.id` mismatch; `thread: null` without and with a token; an empty `thread`; duplicate ids; a tombstone pointed
  at and one not; a dropped middle post; the start cut off; a cycle; a quote by another account and a quote tombstone
  inside an entry; a token user whose FxTwitter thread has a gap (no fallback). The stand-in test checks no
  `Authorization` header reaches `/2/thread`.
