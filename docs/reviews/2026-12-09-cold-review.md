# Cold review: discovery decision and ADRs 0001-0006

Reviewed at `330ba20` (2026-12-09); `3dab2c9` and `330ba20` landed mid-review, and the findings use the current
text. Tags: **code** (read at the pinned SHA), **repo**, **reasoning**. No network calls.

## Verdict

The case for a narrow, official-API tool holds up. Competitors really do present partial results as whole: I
checked five of those claims in code and they hold. The memo overstates its evidence in three places, though, and
the status model can still produce a false `complete`. It can do so in exactly the cases the product exists to get
right: imported JSON, threads and articles. Launch viability is also still open while the ADRs are "accepted" and
`packages/` is already scaffolded. Fix 1 to 3 before freezing the recording format.

## Findings

**1. Critical: an imported JSON file can be marked `complete`.** ADR 0002:36 allows `complete` when the source is
"the official API or its saved JSON". ADR 0003:23-26 defines the recording as `{ lookup, conversation? }`, with no
request URL, field list, expansions, HTTP status or page tokens (repo).
- A response saved without `note_post`/`note_tweet` or `article` in the requested fields looks whole.
- So does a file edited by hand, or one with a page cut off.
- ADR 0004:26-27 has the site running "on fixtures and import only", so a visitor could upload made-up JSON and get
  a `complete` page carrying X attribution.

Fix: cap `import-api-json` at `unknown`, with the reason `import_unverified`, unless a live lookup confirms it. Put
the request parameters, HTTP status and every page in the recording. Never show imported content on the site as X
content.

**2. Critical: a `complete` thread rests on facts that can't be checked.** ADR 0002:51 counts a thread as complete
when full-archive search returns "a contiguous self-reply chain from the root with no `next_token`". That leaves
four gaps (reasoning):
- No `next_token` only shows that paging ended. It says nothing about posts the search index left out or hasn't
  caught up on yet, or about posts at the end of a thread the author is still writing. A missing last post leaves
  no gap to detect.
- "Contiguous" isn't defined when the author's self-replies branch, or when the author replies to other people in
  the same conversation.
- A request for a single post from inside a thread can come back `complete` with no `thread_not_requested` reason.
- Whether quoted posts are in scope isn't defined. `embed(postId)` has no status rule for a quoted post that is
  deleted or protected.

Fix: `complete` covers only the chain that can be proven, root to focal, through parent lookups. Everything after
the focal post always carries `thread_tail_unverifiable`, which gives `unknown` unless the author has explicitly
marked the end. Add rules for quotes and branches, and add a fixture for each.

**3. High: articles have no positive test of completeness.** Under ADR 0002:36, an article is `complete` whenever
no failure signal shows up. heyjello's type for the official response (`scripts/types.ts:6-18`, code) has
`plain_text`, `preview_text` and `entities.code`. That suggests the flat path in D1 is the likely outcome, and if
only `preview_text` comes back, nothing tells it apart from a body.
- `/i/article/` IDs probably can't be resolved: the Articles endpoints are write-only (`primary-sources.md:72-75`).
  `xapi-test.mjs:70` filters those inputs out, yet `feature-matrix.csv:12` lists support as a gap to fill.

Fix: articles stay `unknown` at most until the keyed test sets a check, such as `plain_text` length against the
baseline's FxTwitter `bodyChars` for A1, A3 and D1. Drop `/i/article/` from v1 or return `unavailable`.

**4. High: the build decision runs ahead of its gate.** The memo is a draft (line 3) and viability is "unresolved"
(line 18). Even so, ADRs 0001-0004 and 0006 are "accepted", and `packages/core` exists with zod and ajv installed
(repo).
- The $2 test decides whether articles, the main point of difference, are possible at all.
- heyjello is MIT and uses the same official-API source (`x-api.ts:4`, code). Memo lines 55-58 now name it as the
  like-for-like comparator, but the three-path table (lines 41-45) never weighs contributing to it.

Fix: run `xapi-test.mjs` before more code, and add a heyjello row with the reason it was rejected.

**5. High: the budget's "hard ceiling" is not hard.** ADR 0004:17-18 says the prepaid balance "can't be
overspent". The pricing page offers auto-recharge (`primary-sources.md:32`).
- Each conversion's cost has no upper limit: a thread search returns up to 100 posts a page, the billing of
  expanded users is unverified (line 29), and deduplication is a "soft guarantee".
- Per-instance counters and per-IP limits don't stop someone rotating IP addresses.

Fix: before going live, require auto-recharge off and a spending limit set in the console. Add a per-conversion
cost cap (pages and posts) that fails closed before the call.

**6. High: three policy gaps are missing from the risk table.**
- The site's route handler returns full post JSON. Developer Policy allows only IDs "via an API"
  (`primary-sources.md:125-129`), and lines 139-141 call this unresolved, yet memo lines 63-73 leave it out.
- D3 (line 86) lists display requirements without the avatar and the timestamp linked to the permalink, and ADR
  0002:42-44 backslash-escapes post text, which arguably alters it.
- ADR 0004:21 purges "on deletion signals" without naming where those signals come from.

Fix: add a policy risk row. The site serves rendered HTML only, with no documented JSON endpoint or URL swap. Leave
JSON text unescaped and treat escaping as formatting under II.A. Re-fetch before every display or don't cache.

**7. Medium: the prompt-injection defence is syntax only.** ADR 0002:42-44 escapes `#`, `>`, fences and list
markers. Several things are left out:
- setext underlines, `---`, inline HTML and comments, tables, link reference definitions, and bidi or zero-width
  characters;
- a post can copy the "fixed attribution line" and pose as another author;
- natural-language instructions get through untouched.

Fix: wrap each post body in a delimiter with a nonce, or render it as a blockquote. Have the skill tell the agent
the body is data. Add fixtures for each of these.

**8. Medium: some claims marked "measured" aren't backed by the stored results.**
- For A2, the raw Jina record has `shellMarkers: []` and stores no title, final URL or marker
  (`baseline-raw.json:81-89`, `baseline.mjs:113-125`). That contradicts `baseline-results.json:45,48` ("login
  page", "every 200 also contained X login chrome").
- The run sent `X-Respond-With: markdown` (`baseline.mjs:114`), but `repositories.md:23` calls the
  `Markdown Content:` marker measured, and `cluster-c.md:12` links that marker to the default format.
- Memo line 22 says "9 inputs", but recall exists for 7, and FxTwitter is scored against itself.
- The baseline made 29 requests. STATUS.md:41 reports 20, so the 9 mdfromx calls are missing.
- Memo line 36 tags the ToS point "doc", but its application is inference (`primary-sources.md:228-232`).

Fix: relabel as unrecorded or re-run, and correct the counts.

**9. Medium: the measurement plan can't measure real false completes.** Zero false completes on fixtures the team
wrote itself (memo:54) is guaranteed by construction. The held-out split comes from the same authors, and the
article fixtures encode a guessed shape. Fixtures can't catch search-index gaps or field-name drift. Fix: add a
small approved live audit set checked by a person against x.com, and state what fixtures can't show.

**10. Medium: the model leaves out fields the API returns.** The schema has `withheld`, `poll_ids` and
`edit_history_post_ids` (`fixtures/schema/x-api-subset.json:2081,2106,1994`), but ADR 0002 has no block or reason
for any of them. `article_structure_unavailable` gives `partial` even when all the text is there, so an agent can't
tell lost formatting from lost text. The reason code is `note_tweet_missing` (0002:39), while the API uses
`note_post`. Fix: split coverage into text and structure, add the missing reasons, and settle on one field name.

**11. Low.**
- Memo line 31 says x-reader does "no article or thread fetching", but it fetches articles through Jina
  (`twitter.py:347`).
- Memo line 44 says xmcp doesn't "read articles", but it exposes every operation except streams and webhooks
  (`server.py:222-234`), so the `article` field is reachable.
- `feature-matrix.csv:10` cites `src/markdown.ts`; the file is `scripts/markdown.ts`.
- I couldn't confirm FxEmbed's "200 with `thread: null`" (`repositories.md:30`): the twitter provider's
  `thread: null` paths return 404 or 401.
- STATUS.md:50 still mentions a "keyless provider".

## Claims verified as correct

- x-md shows the article preview as the body (`lib/article-markdown.ts:87`).
- x-md's thread outage returns one post labelled `fxtwitter` (`tweet-fetch.test.ts:85-93`). Warnings are added only
  when the source isn't FxTwitter (`converter.ts:228`).
- x-md's `STATUS_PATH` rejects `/i/article/` (`converter.ts:64`).
- heyjello doesn't request `note_tweet` (`x-api.ts:6-15`), fetches one page of `search/recent` with no
  `next_token` (`x-api.ts:127-137`), and flattens articles from `plain_text` (`markdown.ts:162`).
- mijomajic silently falls back to `kind: 'post'` (`post.ts:441-447`).
- x-reader's reason codes are as described (`evidence.py:1197-1203`).
- FxEmbed uses a guest bearer token (`src/constants.ts:62-63`).
- xmcp builds its tools from `openapi.json` and returns raw JSON (`server.py:85-86,338-354`).
- daymade accepts output by marker (`fetch_tweet.py:22`).
- The SHAs match `pinned-shas.txt` for all 7 repos checked.
- Raw baseline: Jina returned 200 on all 9 inputs, E1 has the "page doesn't exist" markers, and x-md returned 404 for
  A2 and E1, with 0 warnings throughout.
