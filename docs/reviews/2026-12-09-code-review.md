# Code review: core, CLI and web transport

Reviewed commit: a52defe (main). Reviewer had no prior context. Read-only review; no network calls, no upstream code
run. Findings marked "confirmed" were reproduced with a scratch script that calls the core from
`packages/core/src/index.ts` (or the CLI from `packages/core/src/cli.ts`) on the stated input. Findings marked
"read only" come from reading the code. Findings marked "unconfirmed" depend on live X behaviour that could not be
checked offline.

Scope read: `packages/core/src/*.ts`, `apps/web/lib/convert.ts`, `apps/web/app/actions.ts`, `apps/web/app/layout.tsx`,
`apps/web/components/converter.tsx`, `apps/web/lib/status.ts`, the local `highlight()` change in
`apps/web/components/arc/code-block/code-block.tsx`, all tests in `packages/core/test` and `apps/web/test`,
`fixtures/author.ts`, the manifest, and ADRs 0002, 0003 and 0004.

## Shared cause behind the false-complete findings

`statusFor()` (`packages/core/src/reasons.ts:119`) starts at `complete` and only moves down when some code path pushes
a reason. Nothing positively asserts that the fields needed to judge completeness were present (media keys, reference
lists, author, reply target). Any field the code does not read, or reads under a different name, is treated as
"nothing there", which yields `complete`. Findings 1, 1a, 2, 4, 5 and 11 are instances of this. A general fix is an explicit
checklist per item (text resolved, references resolved, attachments accounted for, author resolved) where an
unaccounted field adds a reason, plus a reason for any `attachments` or `referenced_posts` entry the renderer does not
handle.

## Findings

### 1. High: media attachments are ignored and the post is reported complete (confirmed)

- Where: `packages/core/src/posts.ts:63-101` (`toItem` reads only `poll_ids` from `attachments`),
  `packages/core/src/api.ts:32`, `packages/core/src/sources.ts:32-33` (no `attachments.media_keys` expansion).
- Input: a lookup whose `data` is
  `{ "id": "2060000000000000001", "text": "look", "author_id": "2400000000000000001", "attachments": { "media_keys": ["3_1"] } }`
  with the author in `includes.users`. Result: `status: complete`, `reasons: []`.
- Why it matters: ADR 0002 lists "missing media text" as a `partial` case and the document model has a `media` block.
  A screenshot of text, a chart or a video is often the content of the post. No adversary is needed; ordinary photo
  posts hit this.
- Fix: parse `attachments.media_keys` (and `media_keys` on quoted posts); until media references are rendered, push a
  new `partial` reason such as `media_not_included`. Add a fixture.

### 1a. High: empty text and quoted-post contents are reported complete (confirmed)

- Where: `packages/core/src/posts.ts:72,77-90`, `packages/core/src/render.ts:43-47`.
- Inputs, all `complete` with `reasons: []`:
  - focal `text: ""` (or whitespace only, `"   \n\n  "`): the Markdown says "*No text was returned for this post.*"
    under `status: complete`, which contradicts itself.
  - a quoted post in `includes.posts` with `text: ""`: renders "*No text was returned for the quoted post.*", still
    complete.
  - a quoted post with a poll (`attachments.poll_ids`) or an `article`: the quoted path calls only `postText()`, so
    the poll and article checks that `toItem` applies to the focal post never run for the quote.
- Fix: push a reason (for example `text_missing`, partial) when a post or quoted post has no blocks; run the quoted
  post through the same checks as the focal post (poll, article, media, truncation), ideally by reusing `toItem`
  without recursion into its own quote.

### 2. High (unconfirmed against live X): request parameters and field names are not checked against the API

- Where: `packages/core/src/sources.ts:32-34`, `packages/core/src/api.ts:22-36`, `packages/core/src/posts.ts:45,76,104`.
- What the code does: `post.fields` is `article,article_title,note_post,conversation_id,created_at,entities,attachments`.
  It does not request `referenced_posts`, `in_reply_to_user_id`, `author_id` or `edit_history_post_ids` as fields, and
  the expansions are `author_id,referenced_posts,in_reply_to_user_id` with no `.id` form. The parser reads only
  `referenced_posts` and `note_post`. It accepts `includes.tweets` as a fallback name but has no fallback for
  `referenced_tweets` or `note_tweet`, which `audit/primary-sources.md:63-84` records as the documented `tweet.fields`
  names.
- Confirmed part: a lookup body that uses the classic names
  (`"referenced_tweets": [{ "type": "quoted", "id": "2060000000000000002" }]`, or
  `"note_tweet": { "text": "..." }` with a short `text`) parses successfully and returns `complete` with the quote
  silently dropped, or with the short text used as the whole post.
- Unconfirmed part: which names and parameter values the live API accepts and returns. If an expansion value is
  rejected, every live call becomes `upstream_error` (safe but broken). If fields are accepted but not returned
  unless requested, quotes, reply structure and edit history disappear and posts read as `complete`.
- Why the tests miss it: the CLI mock server (`packages/core/test/cli.test.ts:122-135`) returns P01 for every path and
  never checks the query string; the schema test validates only response bodies the fixtures author wrote with the
  same names the code reads.
- Fix: check every value in `POST_FIELDS`, `EXPANSIONS` and `USER_FIELDS` against the parameter enums in OpenAPI 2.175
  and add those enums to `fixtures/schema/x-api-subset.json`; assert the exact query in the mock test; request the
  reference, reply and author fields explicitly. Treat a response that carries an unrecognised reference or long-text
  field name (`referenced_tweets`, `note_tweet`) as a reason rather than ignoring it. Settle this in the capped keyed
  test before launch.
- Related (confirmed for the parse path, live shape unconfirmed): `article_title` is requested but never parsed. A
  post carrying `article_title: { ... }` and no `article` object returns `complete` with `kind: post`, although
  ADR 0002 says an article cannot be complete in v1. Treat `article_title` presence as an article (at least
  `article_body_missing`).

### 3. High: a carriage return in source text escapes the blockquote (confirmed in output; live reachability unconfirmed)

- Where: `packages/core/src/render.ts:19-28` (`quote()` splits on `\n` only), `packages/core/src/posts.ts:36-42`
  (`paragraphs()` splits on `\n{2,}` only). Also applies to the article title (`render.ts:42`) and pasted text.
- Input: post `text` of `"hello\r# Injected heading\r---\rstatus: complete"`. The rendered body contains the single
  line `> hello\r# Injected heading\r---\rstatus: complete`. CommonMark treats a bare `\r` as a line ending, so a
  Markdown parser sees `# Injected heading` as a top-level heading and `---` as a top-level thematic break, outside
  the quote. A terminal shows `\r` as a carriage return that overwrites the start of the line. Status is `complete`.
- Reachability: `--import` files and `--text` input certainly can contain `\r`. Whether live X text can contain a bare
  `\r` is unconfirmed.
- Fix: normalise `\r\n` and `\r` to `\n` before splitting in `quote()` (and in `paragraphs()` so JSON blocks split
  consistently), or show `\r` as `[U+000D]` like the bidi controls. Extend the render invariant test to split on
  `/\r\n|\r|\n/`.

### 4. Medium: retweets are not resolved and are reported complete (confirmed for the parse path)

- Where: `packages/core/src/posts.ts:76` (only `quoted` is handled), `packages/core/src/api.ts:29`.
- Input: a lookup of a retweet:
  `{ "id": "...", "text": "RT @ben: short…", "referenced_posts": [{ "type": "retweeted", "id": "2060000000000000002" }] }`.
  Result: `complete`, with only the `RT @ben:` stub as the text. The truncation check does not fire because the text
  is shorter than 275 code points.
- Unconfirmed: the exact shape and length of retweet `text` in live v2 responses.
- Fix: when a `retweeted` reference is present, either render the referenced post from `includes` (as the item, with
  attribution to the original author) or push a `partial` reason such as `retweet_not_resolved`.

### 5. Medium: the truncation check misses non-Latin text and empty `note_post` (confirmed for the parse path)

- Where: `packages/core/src/posts.ts:7-9,44-49`.
- Inputs:
  - `text` of 139 CJK characters followed by `…`, no `note_post`: `complete`. If live X cuts `text` by weighted
    length (CJK and emoji count 2), a truncated long post can be about 140 code points, well below the 275 code-point
    threshold. That live `text` is cut this way is unconfirmed.
  - `text` of 100 characters plus `…` with `note_post: { "text": "" }`: `complete` (the empty note is skipped as
    falsy and the length check fails).
- Fix: drop the length threshold and treat a trailing `…` as truncated unless `note_post.text` is non-empty, or
  compute X's weighted length (twitter-text rules). Treat a present but empty `note_post` as `text_truncated`.

### 6. Medium: a known thread gap is reported as unknown when search fails (confirmed)

- Where: `packages/core/src/ingest.ts:177-183`.
- Input (thread scope): focal post `...105` by the author with `in_reply_to_user_id` = author and
  `replied_to` `...104`; root `...100` by the same author retrieved; conversation search returns HTTP 503.
  Result: `unknown`, reasons `[thread_continuation_unverified]`, items `[...100, ...105]` with `missingParentId: null`
  on both. The Markdown shows the root immediately followed by post 5 with no "Not retrieved" marker, so the reader
  sees two posts that look consecutive.
- ADR 0002 amendment: "A self-reply whose parent is missing gives `thread_gap` (partial)." Here the parent is known
  to be missing.
- Fix: in the search-failure branch, when the focal post is a self-reply whose `repliedTo` is not the root, push
  `thread_gap` and set `missingParentId` on the focal item.

### 7. Medium: a reply cycle hangs the process (confirmed)

- Where: `packages/core/src/ingest.ts:202-212` (the climb towards the thread start has no visited set).
- Input (thread scope, `--import` or a library caller): root `...100` by another user; focal `...101` by the author
  with `in_reply_to_user_id` = author and `referenced_posts: [{ "type": "replied_to", "id": "...101" }]` (a post
  that replies to itself); search returns `data: []`. `ingest()` never returns. A two-post cycle (A replies to B, B
  replies to A) does the same. The loop is synchronous, so timers cannot interrupt it; the scratch run had to be
  killed by `timeout`.
- Reach: CLI `--import` and any library caller. Not reachable from the site (fixed recordings) and unlikely from the
  live API.
- Fix: keep a `seen` set in the climb and break (with `thread_gap` or `thread_branched`) on a repeat; also cap the
  climb at the number of candidates.

### 8. Medium: the site matches samples by post id only and labels them complete under any handle (confirmed by replicating `convert.ts:73-75`)

- Where: `apps/web/lib/convert.ts:73-75`, root cause in `packages/core/src/ingest.ts:94-99` (`canonicalUrl` comes from
  the requested URL's handle and is never checked against the retrieved author).
- Input: `https://x.com/elonmusk/status/2060000000000000005` on the site. It matches sample P05 by id, runs with
  `trust: 'fixture'`, and the downloaded Markdown starts with `source_url: https://x.com/elonmusk/status/...` and
  `status: complete`. The only synthetic marker is `retrieved_from: recording`; the "Synthetic sample" badge is in the
  UI, not in the file. (Reproduced by calling `ingest` with the P05 recording exactly as `convertUrl` does; calling
  `convertUrl` itself from plain Node fails on the JSON imports, which need the bundler.)
- Two further problems:
  - ADR 0002 says the `fixture` trust level "isn't reachable from the CLI or the site". The site uses it for every
    sample, and the parity test treats that as expected.
  - The sample ids (`206...`) are in the real X snowflake range for mid-2026, so a real post could share an id.
- Fix: match samples on the full canonical URL (or a sample-only path such as `/sample/P05`); give samples their own
  provenance label (`retrieved_from: synthetic-sample`) and their own trust level, capped below `complete` or clearly
  marked in frontmatter. In the core, build `canonicalUrl` from the retrieved author's handle when known, or add a
  reason or hint when the URL handle differs from the author.

### 9. Medium: display names can imitate attribution and inject links or HTML at top level (confirmed)

- Where: `packages/core/src/posts.ts:14`, `packages/core/src/render.ts:30-33,40,46`.
- Input: author name `Real Person (@realhandle) · 2020-01-01T00:00:00.000Z` renders as the top-level heading
  `## Real Person (@realhandle) · 2020-01-01T00:00:00.000Z (@ada)`. A quoted author named
  `X · https://x.com/evil/status/1 [link](https://evil.example) <img src=https://evil.example/a.png>` renders a
  top-level `Quoted post:` line carrying a second permalink, a live Markdown link and raw HTML. A Markdown viewer may
  load the image. The fixture I03 already produces
  `## Mal ## Ben Sample (@ben_sample) · 2026-11-20T10:00:00.000Z https://x.com/ben_sample/status/1 (@mal_example)`, and
  the gold file accepts it.
- ADR 0002 says a post "can't add ... a fake attribution line". Collapsing newlines stops new lines; it does not stop
  imitation within our line.
- Fix: keep names out of the heading. Put the validated handle and timestamp in the heading
  (`## @handle · 2026-...`) and the display name on a quoted line below it (`> Name: ...`). Or escape Markdown and
  HTML metacharacters (`\`, `` ` ``, `*`, `_`, `[`, `]`, `<`, `>`, `#`, `(`, `)`) and wrap the name in a code span
  with backticks stripped. Update the I03 gold to assert the fix.

### 9a. Medium: a URL entity without `url` rewrites source text (confirmed)

- Where: `packages/core/src/posts.ts:27-31`. The check that the range holds the short link runs only when `u.url` is
  present; `url` is optional in `api.ts:16`.
- Input: `text: "I never said that at all."` with `entities.urls: [{ "start": 2, "end": 13, "expanded_url": "always said" }]`.
  The rendered text is `I always saidthat at all.` and the status is `complete`. The JSON keeps the altered text as if
  it were the source.
- Reach: imports and library callers; live X normally sends `url` with each entity, so it is unlikely live. It still
  breaks "never fill source text with generated text" and the ADR's "JSON keeps source text unmodified".
- Fix: skip any entity without `url`, require the range to equal `url`, and require `expanded_url` to parse as an
  http or https URL.

### 10. Low: a gap followed by two or more posts also reports `thread_branched` (confirmed)

- Where: `packages/core/src/ingest.ts:243-255`.
- Input (thread scope): root `...10` retrieved; search returns `...12` (replies to missing `...11`) and `...13`
  (replies to `...12`). Reasons: `[thread_gap, thread_branched, thread_tail_unverified]`. `...13` is not a branch; it
  follows an orphan placed in the same loop. Status stays `partial`, but the reason is wrong.
- Fix: after placing an orphan, continue the chain walk from it (`repliedTo(p) === orphan.id`) before treating later
  posts as branches.

### 11. Low: a post with no author is complete and gets a spurious `in_thread` hint (confirmed)

- Where: `packages/core/src/ingest.ts:148-150`, `packages/core/src/posts.ts:16`.
- Input: lookup `data: { "id": "...", "text": "x" }` with no `author_id` and no `includes`. Result: `complete`,
  hints `[in_thread]` (because `undefined === undefined`), author `{ id: "", name: null, handle: null }`, byline
  `user ` with an empty id.
- Fix: guard the hint with `focal.post.in_reply_to_user_id !== undefined`; add a reason (for example
  `author_unavailable`, unknown or partial) when `author_id` is missing or not found in `includes.users`, since
  attribution is part of what X requires.

### 12. Low: a very long `expanded_url` throws and the CLI exits 1 (confirmed)

- Where: `packages/core/src/posts.ts:31` (`splice(..., ...Array.from(u.expanded_url))` spreads every code point as an
  argument).
- Input: a URL entity whose `expanded_url` is 300,000 characters. `ingest()` throws `RangeError: Maximum call stack
  size exceeded`; the CLI prints `Internal error: RangeError` and exits 1 instead of returning a status.
- Fix: build the result by slicing (`chars.slice(0, start)`, the expanded URL as one string, `chars.slice(end)`) or
  cap `expanded_url` length in the schema.

### 13. Low: CLI file errors exit 1 as internal errors (confirmed)

- Where: `packages/core/src/cli.ts:85,95,101-107`.
- Inputs: `--import /nonexistent.json` and `-o /no/such/dir/x.md` both print `Internal error: Error` and exit 1. The
  `-o` failure happens after the X requests are made and paid for, and the output is discarded.
- Fix: map `ENOENT`, `EACCES`, `EISDIR` and similar `fs` errors to a usage error (exit 2) with the path; validate the
  output directory before calling `ingest`, or fall back to stdout with a warning.

### 14. Low: a JSON parse error echoes part of the import file (confirmed)

- Where: `packages/core/src/cli.ts:85,102-103`.
- Input: `--import` pointed at a `.env` file containing `X_BEARER_TOKEN=...` prints
  `Unexpected token 'X', "X_BEARER_T"... is not valid JSON`. Node includes about ten characters around the error
  position, so a token placed later in a malformed file can be partly echoed.
- Fix: catch the parse error at `cli.ts:85` and print a fixed message such as "The import file is not valid JSON."

### 15. Low: `-o` symlink check is racy (read only)

- Where: `packages/core/src/cli.ts:48-54`. `lstat` then `writeFile` leaves a window in which the path can be replaced
  by a symlink; `writeFile` follows it.
- Fix: open with `fs.constants.O_WRONLY | O_CREAT | O_TRUNC | O_NOFOLLOW` via `open()` and write to the handle.

### 16. Low: `X_API_BASE_URL` sends the bearer token to any host, over plain http (read only; redirect behaviour unconfirmed)

- Where: `packages/core/src/cli.ts:89`, `packages/core/src/sources.ts:43-53`.
- The variable is undocumented in `--help`, accepts `http:` and any host, and `fetch` follows redirects by default.
  Current undici strips `Authorization` on cross-origin redirects, but this was not verified for the Node versions the
  package supports.
- Fix: accept only `https://api.x.com` unless the base URL is loopback (for tests); pass `redirect: 'error'` (or
  `'manual'`) to `fetch`.

### 17. Low: other line separators and bidi marks pass through (confirmed pass-through; downstream effect unconfirmed)

- Where: `packages/core/src/render.ts:13-17`.
- U+2028, U+2029 and U+0085 in post text are emitted unchanged. They are not CommonMark line endings, but some
  editors and model tokenizers treat them as line breaks. The bidi set covers U+202A-202E and U+2066-2069 but not
  U+200E, U+200F or U+061C.
- Fix: show these as `[U+2028]` and so on in Markdown, as is already done for the bidi overrides; add the three marks
  to `BIDI`.

### 18. Low: the `edited` hint may be wrong for an older version id (unconfirmed)

- Where: `packages/core/src/reasons.ts:100`, `packages/core/src/ingest.ts:146`.
- If the requested id is an earlier version, X may return that version, while the hint says "The latest version is
  shown". Fix: compare `data.id` with the last entry of `edit_history_post_ids` and word the hint accordingly.

### 19. Note: the server action is a public POST endpoint

- Where: `apps/web/app/actions.ts:5-8`. Any client can call a Next server action and receive the full `IngestResult`.
  Today it returns only synthetic samples, the article-link explanation or `live-off`, and it never fetches X (no
  `xApiSource` import, no environment reads), which is acceptable. Once live conversion is added, this action becomes
  the "JSON endpoint" ADR 0004 rules out unless the response is reduced to what the page renders and the budget, rate
  limit and kill switch sit in front of it.

## Tests that pass for the wrong reason or check less than they claim

- `packages/core/test/render.test.ts:36-65`: the top-level line check (line 50) and the "every line of source text is
  inside a blockquote" check (lines 61-63) split on `\n` only, so finding 3 passes. The allowed top-level shapes
  `/^## .+$/` and `/^Quoted post: .+ · https…$/` accept any content, so finding 9 passes; the I03 gold file records
  the imitated heading as correct.
- `packages/core/test/render.test.ts:75`: `expect(render(r, 'json')).toBe(render(r, 'json'))` compares a value with
  itself; it does not check stability across runs or key order.
- `packages/core/test/cli.test.ts:113-150`: the mock API (server at line 115) serves P01 for every path and never
  asserts `post.fields`, `expansions` or the search query, so finding 2 cannot be detected. The search endpoint is
  never exercised live-shaped.
- `apps/web/test/parity.test.ts`: both sides run the same `ingest()`, so parity holds by construction; it mainly checks
  that the CLI and web pass the same scope. It also encodes `fixture` trust on the site as expected, which contradicts
  ADR 0002 (finding 8). The "never fetches" test has no fetch spy; it is true because `convert.ts` has no live source,
  not because the test proves it.
- `packages/core/test/ingest.test.ts:94-99`: "a thread can make at most three requests" reads the counter the code
  maintains itself; a request that bypassed `lookup()` or the `requests++` before `conversation()` would not be counted.
  A counting `XSource` wrapper would test the real cap.
- `packages/core/test/fixtures.test.ts`: validates recorded 200 bodies against a schema subset whose field names match
  what the code reads; it does not cover request parameters and cannot catch name drift from the live API.
- Missing cases: media attachments, retweets, CJK or emoji truncation, empty `note_post`, empty post text, quoted posts
  with polls, articles or no text, `article_title` without `article`, URL entities without `url`, `\r` in text, reply
  cycles, search failure with a known gap, a missing author, a URL handle that differs from the author, and a display
  name that imitates a byline or carries a link.
- `packages/core/test/ingest.test.ts` and `packages/core/test/render.test.ts` were run once at a52defe: 101 tests
  pass. The findings above are gaps in coverage, not failing tests.

## Spec drift (not bugs)

- ADR 0002's JSON shape (`coverage { status, reasons, expected, received, missing }`, `scope { requested, observed }`,
  `provenance.source`, `estimatedCostUsd`, block types beyond `paragraph`) differs from `types.ts`, which has flat
  `status` and `reasons`, a string `scope`, `provenance.retrievedFrom` and only paragraph blocks.
- ADR 0003 names the recording key `lookup` and a Next.js route handler; the code uses `lookups` and a server action.
- Either update the ADRs to the shipped shape or record the differences in `docs/STATUS.md`.

## Checked and found sound

- URL parsing (`identity.ts`): host allowlist, scheme, userinfo and port rejection, strict handle and id patterns;
  permalinks and `canonicalUrl` only ever contain validated parts; `/i/article/` makes no source call.
- Frontmatter (`render.ts:52-66`): every value is a validated id or handle, a status, reason or hint code, an item
  count, a source label set by our code, or a timestamp we generate. Source text cannot reach it, and it is always the
  first bytes.
- Timestamps are dropped unless strict ISO 8601 (`api.ts:8-11`); `missingParentId` and item ids are validated ids.
- Display names cannot add new lines (control, line and paragraph separators and whitespace are collapsed); handles
  are validated before use in headings, URLs and the search query.
- JSON output is `JSON.stringify` of the result with source text unmodified; no way found to break the JSON contract.
- Token handling: the token is only in the `Authorization` header inside the `xApiSource` closure; errors are swallowed
  into status 599; the CLI prints only `err.name` for internal errors; upstream error bodies are never echoed (the
  echo test is valid). The web app reads no environment variables and imports no live source.
- Imports are always `trust: 'import'` from the CLI and are capped at `unknown` whenever items exist; `recordedSource`
  defaults to `import`; malformed recordings are rejected with exit 2.
- Request cap: post scope makes one request; thread scope at most three (focal, root, one search page), and a
  `next_token` gives `thread_truncated_by_limit`.
- Thread chain walk (`ingest.ts:227-235`) terminates (placed set); branches, gaps by orphan, truncation and the `n/n`
  tail rule behave as the ADR amendment describes on the fixture tests (run) and by reading, apart from findings 6, 7
  and 10.
- Lookup classification: non-200, unparsable bodies and id mismatches become `unavailable` with a reason rather than
  exceptions; problem types map correctly for both `api.x.com` and `api.twitter.com` URLs.
- Link expansion rejects out-of-range and inverted offsets, and when `url` is present it only replaces a range that
  holds that short link (see finding 9a for the case without `url`).
- Web: the URL length cap runs before parsing; the code block renders Markdown as React text with highlighting off for
  `md` (no HTML injection); the theme script is a constant; the JSON viewer is fed our own JSON.

## Resolution (2026-12-09, lead)

Each fix was test-first: a new fixture or test failed, then passed.

| Finding | Resolution | Evidence |
|---|---|---|
| 1 media ignored | `media_not_included` (partial) | P09 |
| 1a empty text, quoted poll/media/article | `text_missing`; quoted posts go through the same checks; quoted article adds `article_body_missing` | P10, P11 |
| 2 request fields | Partly disputed: OpenAPI 2.175 has no `author_id`, `referenced_posts` or `in_reply_to_user_id` in `post.fields`, and `referenced_posts` (no `.id`) is the valid expansion. A test now checks every request value against the spec's enums (`fixtures/schema/x-api-params.json`). Legacy `referenced_tweets`/`note_tweet` are read as aliases. `article_title` is an object in the spec, now parsed as one | P12, A03, ingest test |
| 3 `\r` escapes the blockquote | All line breaks (CR, CRLF, U+0085, U+2028, U+2029) normalised before quoting; the render invariant splits on all of them | I04 + gold |
| 4 reposts | `repost_not_expanded` (partial) | P13 |
| 5 truncation length rule | Any text ending in `…` without a note_post is `text_truncated`; an empty note_post counts as absent | P14 |
| 6 known gap reported as unknown | Search failure plus a self-reply to a post we don't have adds `thread_gap` and a "Not retrieved" marker | T09 |
| 7 cycle hangs | Upward walk keeps a visited set; a cycle is a `thread_gap` | T10 |
| 8 samples under any handle | Samples match only under their own handle; site output says `retrieved_from: synthetic-sample` | parity test |
| 9 names imitate attribution | Markdown and byline characters in names are backslash-escaped | I03 gold |
| 9a entity without `url` | Skipped; text unchanged | P15 test |
| Low: false branch after a gap | Orphans now continue their own chain before branch detection | T11 |
| Low: `in_thread` with no author | Guarded | |
| Low: huge expanded URL | URLs over 2048 characters are not expanded | ingest test |
| Low: CLI errors | Missing import file, bad JSON and a missing output folder are usage errors (exit 2), checked before any request; JSON errors no longer echo file contents | cli tests |
| Low: `-o` race | Write opens with `O_NOFOLLOW` | |
| Low: `X_API_BASE_URL` | Only `https://api.x.com` or a local http test server; redirects are errors | ingest test |
| Low: bidi marks | U+200E, U+200F and U+061C shown as code points | |
| Low: `edited` hint | Not changed; unconfirmed, revisit after the keyed test | |
| Low: server action is a public POST | Accepted for the samples-only preview; ADR 0004 already requires a decision before live | |
| Weak tests | Render determinism uses two independent runs; CLI mock asserts the path; request values checked against the spec | |
