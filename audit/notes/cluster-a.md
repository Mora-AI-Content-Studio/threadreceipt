# Cluster A: x-md, x-to-markdown, tweet.md skill

Audit date 2026-12-09. Read-only review of shallow clones in `audit/vendor/`. No install, build, test or repo
script was run. Repo files (README, AGENTS.md, CLAUDE.md, SKILL.md, DECISIONS.md) were read as data.

Pinned SHAs (`audit/pinned-shas.txt`):

| Repo | Short SHA | Full SHA |
| --- | --- | --- |
| pc-style/x-md | `2fc67fd` | 2fc67fd505e5958802de2214fcd4c70ebb48f591 |
| heyjello/x-to-markdown | `953fabe` | 953fabe7d514a23f37ca5db0c583fa3d96984ae4 |
| tweet-md/skill | `11db4db` | 11db4dbc0f4c681672c548954a6ae4872cd39e2c |

Citation form: `repo@sha:path:symbol` (line numbers are given where useful). Bare paths take the prefix of
their section: section A is `x-md@2fc67fd:`, section B is `x-to-markdown@953fabe:`, and section C is
`tweet-md-skill@11db4db:`.

Sources for GitHub and npm facts:

- `gh repo view`, `gh issue list` and `gh pr list --state all`.
- `gh api repos/<owner>/<repo>/contributors`.
- `npm view <pkg>`.
- Repo pages: https://github.com/pc-style/x-md, https://github.com/heyjello/x-to-markdown,
  https://github.com/tweet-md/skill. Issue and PR numbers resolve under `/issues/N` and `/pull/N` there.
- npm pages: https://www.npmjs.com/package/mdfromx, https://www.npmjs.com/package/x-to-markdown. "Doc says" means a README, docs or
skill claim. "Code does" means traced in source at the pinned SHA. "Inferred" means a conclusion from reading
code or public API behaviour that was not executed or measured.

## Summary for the decision

1. **No competitor has honest completeness status.** None returns a per-result status of the form
   complete / partial / unavailable / unknown, and none reports missing blocks.
   - **x-md comes closest**, and only for JSON and MCP. It returns a free-text `warnings: string[]`, a `source`
     provider name and `fetched_at` (`x-md@2fc67fd:lib/converter.ts:ConvertSuccess`). It also fails retryably
     instead of returning a truncated parent chain (`lib/fxtwitter.ts:parentContextError`).
   - **The x-md Markdown body carries no warnings.** The default `text/markdown` response shows only a count in
     the `X-Warnings` header (`lib/converter.ts:markdownResponse`).
   - **x-md still has at least seven false-complete paths** (section A4).
   - **x-to-markdown has no status model at all.** It silently drops quoted posts on URL input, truncates long
     posts (inferred), and on old threads returns a single post labelled `tweetCount: 1`.
   - **tweet.md is closed.** Its skill documents a thread-cap header (`X-Tweetmd-Cap-Hit`) and a 404 for an
     unavailable post. Nothing else is documented.
2. **Providers.**
   - **x-md:** FxTwitter (public `api.fxtwitter.com`, or a self-hosted FxEmbed fork pool), then
     `cdn.syndication.twimg.com`, then Context.dev, then Firecrawl. The last two are optional and paid. Search
     also uses logged-in X sessions (`auth_token`/`ct0` cookies) through `@the-convocation/twitter-scraper`, but
     only for search, not for post conversion.
   - **x-to-markdown:** the official X API v2 with a Bearer token only.
   - **tweet.md:** says it uses the X API (doc says, closed service).
3. **Contribution fit.** x-md is the only realistic upstream target.
   - **Openness:** MIT licence, active, and it has merged external PRs (#169-#171 by KTS-o7).
   - **Design fit:** its stated philosophy ("never a complete-looking truncated thread") matches ours.
   - **Cost:** a status field touches about 15 files, including the generated OpenAPI and SDK, and needs a
     cache-key version bump.
   - **Brand fit:** the maintainer's AGENTS.md keeps provider talk off the landing page. x-md is a hosted service
     first, its CLI is a thin client, and it depends on a third-party FxTwitter. Our "local, own-key, provenance"
     story would not fit there.
   - **x-to-markdown:** small and easy to patch, but it is a single-author repo (10 commits) with 0 stars and
     has been dormant since 2026-09.

---

## A. pc-style/x-md (`2fc67fd`)

### A1. Licence, manifest and distribution

- **Licence:** MIT, `x-md@2fc67fd:LICENSE` ("Copyright (c) 2026 x.md contributors"). `package.json` has
  `"license": "MIT"`, and GitHub reports `mit`.
  - `src/gradient-engine/LICENSE` is a vendored MIT engine.
  - `src/gradients-pro/*` holds gradients.sh Pro components used "under the owner's Pro license"
    (`AGENTS.md`, Gradients bullet). That code cannot be relicensed or copied.
- **Manifest:** `x-md@2fc67fd:package.json`, `name: "x-md"`, version 1.1.2. It is a Bun workspace with
  `packages/*`.
- **Runtime dependencies:** 10, plus 11 dev dependencies.
  - Most relevant: `@the-convocation/twitter-scraper` ^0.22.3, patched via
    `patches/@the-convocation%2Ftwitter-scraper@0.22.3.patch`.
  - Also: `zod`, `posthog-node`, `posthog-js`, `@vercel/functions`, `@vercel/analytics`, `gsap`,
    `tailwindcss`, `@tailwindcss/vite`, `@usenotra/geo`.
- **Language:** TypeScript, run on Bun 1.4 (`.bun-version`), deployed on Vercel (`vercel.json`). One Cloudflare
  Worker prototype lives in `workers/fx-proto/`.
- **Distribution:** primarily a hosted API.
  - Hosted at https://mdfromx.com (also x.pcstyle.dev). The README says "no X API key is required for the
    default provider path" (doc says).
  - **SDK:** npm package `mdfromx` 0.1.2 at `packages/sdk/package.json`, published (`npm view mdfromx` →
    0.1.2, modified 2026-11-04).
  - **MCP server:** Streamable HTTP at `/mcp` (`lib/mcp.ts`). Tools: `x_md_get_post`, `x_md_get_profile`,
    `x_md_search_posts`, `x_md_get_followers`, `x_md_get_following`, `x_md_import_posts`, `submit_feedback`
    (`lib/mcp.ts:280-505`).
  - **Agent skills:** `skills/browse-x/SKILL.md` and `skills/import-x-history/SKILL.md`, installed via
    `bunx skills add pc-style/x-md --skill browse-x` (README, doc says). The browse-x CLI
    (`skills/browse-x/scripts/browse-x.ts`) is a thin HTTP client of `https://mdfromx.com`, overridable with
    `X_API_BASE` (`browse-x.ts:30,187`). It does no local fetching from X.
  - **Discovery documents:** `public/llms.txt`, `public/openapi.json`, `public/.well-known/*` (agent-card,
    mcp server-card, ard.json).
  - **Self-hosting:** documented in `docs/self-hosting.mdx`.

### A2. Trace: URL to Markdown or JSON (post conversion)

1. **Entry.** `api/convert.ts` default export `withErrorTracking(withServerEvents('convert', handler))`
   (line 151). It calls `convertTweet` (line 42) and then `markdownResponse` (line 128).
   - `middleware.ts:CONVERT_PATH` routes `/{handle}/status/{id}`, `/api/v1/posts` and `/api/convert` here.
2. **URL parsing.** `lib/converter.ts:parseStatusUrl`.
   - **Allowed hosts** (`ALLOWED_HOSTS`): `x.com`, `twitter.com`, `www.twitter.com`, `mobile.twitter.com`,
     `x.pcstyle.dev`, `mdfromx.com` and `PARALLEL_HOSTS`. Also `localhost`, `127.0.0.1`, any `*.vercel.app`,
     and the request's own origin. A leading `www.` is stripped.
   - **Path:** must match `STATUS_PATH` = `/{handle 1-15}/status/{digits}` with an optional `/photo|video/N`.
   - **Not accepted:** `/i/article/{id}` and `/i/web/status/{id}` fail `STATUS_PATH` with `invalid_path`.
     `/i/status/{id}` passes, with handle `i`.
   - **t.co:** expanded one hop with a HEAD request, client-side only in the browse-x CLI
     (`skills/browse-x/scripts/browse-x.ts:174-185`).
   - **Alternative input:** `resolveTarget` also accepts a `handle` + `id` pair.
3. **Options.**
   - `parseThread`: `off` | `full` (default, limit 100) | 2-100.
   - `parseContext`: `full` | `thread`.
   - `parseReplies`: `top` (default) | `recent` | `off`.
   - Also `userinfo`, `format` (`markdown` | `obsidian` | `json`), `nocache` and `full`.
4. **Cache.** `withCache` with key `{v:7, resource:'post-snapshot', id, handle, thread, context, replies}`
   (`converter.ts:convertTweet`). Before caching, every post is rendered once to catch malformed provider
   payloads.
5. **Fetch.** `lib/tweet-fetch.ts:fetchPosts`.
   - **`thread=off`:** `fetchStatusWithFallback`.
   - **`thread=full`:**
     1. `fxtwitter.ts:fetchFxFullThread`: FxTwitter `GET {base}/2/thread/{id}`. If that returns 1 item and the
        post has a parent, it walks parents with `fetchFxConversationChain` (`GET 2/status/{id}` repeatedly).
     2. With `context=thread`, `focalAuthorThread` keeps only the focal author's posts.
     3. With replies on, `fetchFxConversationReplies`: `GET 2/conversation/{id}?ranking_mode=likes|recency`.
        Results are filtered to direct replies and the top 10 are kept.
     4. On a non-hard failure it falls back to `fetchStatusWithFallback`. If that served FxTwitter and the post
        has a parent, it re-walks the chain.
   - **`fetchStatusWithFallback` provider order** (sequential, first success wins):
     1. FxTwitter `GET {base}/2/status/{id}` (`fetchFxStatus`). The base is picked by `pickFxBase` from the
        `FXTWITTER_BASE_URL` comma list, default `https://api.fxtwitter.com`, with per-base 429 or 5xx cooldown.
     2. X syndication `GET https://cdn.syndication.twimg.com/tweet-result?id={id}&lang=en&token=0`
        (`syndication.ts:fetchSyndicationStatus`). It is started as a hedge after 250 ms but only used if
        FxTwitter fails (`tweet-fetch.ts:73`).
     3. Context.dev `GET https://api.context.dev/v1/web/scrape/markdown?url=<x.com status>`, only if
        `CONTEXT_DEV_API_KEY` is set (`contextdev.ts:fetchContextDevStatus`).
     4. Firecrawl `POST https://api.firecrawl.dev/v1/scrape` (`formats:['markdown']`, `onlyMainContent`,
        `waitFor:2000`), only if `FIRECRAWL_API_KEY` is set (`firecrawl.ts:fetchFirecrawlStatus`).
   - **Fallback triggers:** any thrown error except `private_tweet`, which is terminal (`isHardNotFound`).
     Firecrawl out-of-credits is skipped without replacing `lastError`.
6. **Normalisation.** Everything maps into FxTwitter's shape, `FxTweet` (`fxtwitter.ts:FxTweet`), using
   `normalizeTweet` and `normalizeMedia`, plus `syndication.ts:mapSyndicationTweet`. Each post gets
   `context: 'parent'|'post'|'thread'|'reply'` from `tweet-fetch.ts:annotateAndDedupe`.
7. **Render.** `converter.ts:renderSnapshot`.
   - Applies `limitPostsByRole` and adds the warning "Thread truncated to N posts."
   - For non-FxTwitter sources it adds the warning "Fetched via {source} fallback — threads, full articles, and
     quotes may be limited."
   - Then calls `markdown.ts:renderThreadMarkdown` → `renderSingleTweet`, which uses `article-markdown.ts:articleToMarkdown`,
     `renderQuote`, `renderMedia` and `renderPoll`.
   - `obsidian` adds YAML frontmatter (`source`, `author`, `published`, `thread_posts`, `tags`).
8. **Output.** `converter.ts:markdownResponse`.
   - **JSON:** `{format, url, markdown, posts, compact, warnings, postCount, source, cache, fetched_at}`.
   - **Markdown and HTML:** the body only.
   - **Headers:** `X-Source`, `X-Post-Count`, `X-Warnings` (a count only), `X-Cache`.

### A3. Provider access and credentials

- **No official X API is used anywhere** (code does). A grep of `lib/`, `api/` and `workers/` for `api.x.com`
  and `api.twitter.com` finds nothing.
  Long posts depend on FxTwitter supplying full text (inferred).
- **FxTwitter:** endpoints `2/status/{id}`, `2/thread/{id}`, `2/conversation/{id}`, plus profile, statuses,
  search and followers for browse.
  - `workers/fx-proto/index.ts` header: production can use a self-hosted FxEmbed fork (`xmd-fx`) that "holds its
    own X accounts as Worker secrets".
  - `bench/RESULTS-scale-own-upstream.md` names `xmd-fx.pcstyle.workers.dev`.
  - So the hosted service relies on FxEmbed's guest or account access to X GraphQL, at one remove (inferred;
    FxEmbed internals are covered by another cluster).
- **Session cookies: yes, for search.** `lib/xsearch.ts` header comment: "Own-account X search: SearchTimeline
  via @the-convocation/twitter-scraper using our logged-in sessions".
  - `XSession {id, authToken, ct0}` comes from `X_SEARCH_SESSIONS_JSON` or `accounts.local.json`
    (`xsearch.ts:parseSessions`).
  - Used by browse/search and MCP search, **not** by `tweet-fetch.ts` post conversion (no import).
  - DECISIONS.md notes a local file holding "X session tokens" that was hidden only by `.git/info/exclude`
    before being added to `.gitignore` (`x-md@2fc67fd:DECISIONS.md`, "verified" section).
- **Context.dev and Firecrawl:** Bearer keys from environment variables. `.env.local.example` says "Do not set
  on Vercel Production ... unless you want paid fallbacks". Search can also fall back to Firecrawl `v2/search`
  (`firecrawl.ts:searchFirecrawlStatuses`).
- **Credential handling:**
  - All provider keys come from environment variables (`CONTEXT_DEV_API_KEY`, `FIRECRAWL_API_KEY`,
    `X_SEARCH_SESSIONS_JSON`, `X_MD_ADMIN_TOKEN`, `KV_REST_API_TOKEN`/`UPSTASH_REDIS_REST_TOKEN`,
    `POSTHOG_*`).
  - No caller credential is passed in URLs. The user API key is an `Authorization: Bearer` header
    (`skills/browse-x/SKILL.md`: "never print the key").
  - Telemetry: `server-events.ts:trackUpstream` sends PostHog `upstream_error` with
    `{provider, route, error_type, upstream_status, duration_ms}`. No request URL or key appears in that event
    (code does). Other events were not audited.

### A4. Completeness and status semantics

**What exists (code does):**

- **Warnings:** `ConvertSuccess.warnings: string[]` (`converter.ts:37-49`). Only two producers exist on the post
  path, "Thread truncated to N posts." and the fallback-source sentence (`renderSnapshot`). Both are prose, not
  an enum.
- **Provenance:**
  - `source: 'fxtwitter'|'syndication'|'contextdev'|'firecrawl'` (`tweet-fetch.ts:FetchSource`).
  - `fetched_at` (snapshot time, not upstream age).
  - A per-post `url` (`withSourceUrls`) and a per-post `context` role.
- **Errors:** RFC 9457 problem documents built from `lib/apierror.ts:ERROR_CATALOG` with stable codes
  (`not_found` → 404, `upstream_rate_limited` → 503, `partial_upstream_failure` → 502, and others;
  `docs/(api)/reliability.mdx`).
  - Provider codes such as `private_tweet` (raised in `fxtwitter.ts:fxFetchJson`) are not in the catalogue.
    `apierror.ts:catalogEntry` collapses them to their status class (`codeForStatus`), so `private_tweet`
    surfaces as `not_found`.
  - Only the `detail` text ("Post is private …") separates private from deleted for clients (inferred from
    `catalogEntry` and `problemDetails`).
  - A `NOT_FOUND` from FxTwitter on a profile is treated as ambiguous (503) unless two bases agree
    (`fxtwitter.ts:confirmedProfileMiss`). This is careful and honest.
- **Retryable failure over silent truncation:** `fetchFxConversationChain` throws `ParentContextThrottleError`
  when a parent fetch fails for a reason other than `not_found`. The comment reads: "surface a retryable failure
  instead of returning a complete-looking, truncated thread" (`fxtwitter.ts:fetchFxConversationChain`).
- **Browse and import have stronger signals than posts:**
  - Markdown "> Incomplete pagination (…). Retry the same cursor later; this is not complete coverage."
    (`lib/browse.ts:395`).
  - `degraded` / `X-Search-Degraded` for snippet-backed search.
  - Import `meta.warnings: ["page_missing"]`, `truncated: true`, `floor_reached` (`docs/(api)/reliability.mdx`).

**Doc says:**

- "A successful response does not guarantee an entire conversation" (`docs/(api)/reliability.mdx`,
  "Incomplete results").
- "Inspect JSON `warnings` before assuming a conversation is complete" (`docs/(api)/posts.mdx:67-68`).
- browse-x SKILL.md: "check `warnings`; don't invent missing replies, media, or pinned posts."

**False-complete paths (code does, unless marked):**

1. **Warnings are absent from Markdown.** `renderThreadMarkdown` never receives `warnings`. The default
   `text/markdown` body has no notice, and only the `X-Warnings: <count>` header and `X-Source` hint at it
   (`converter.ts:renderSnapshot`, `markdownResponse`).
2. **Thread outage on a thread head returns one post with no warning.** In `fetchPosts`, if `fetchFxFullThread`
   throws and the focal post has no parent, the result is a single post with `source: 'fxtwitter'`. That
   produces no warning, so the author's continuation is lost silently.
   - The test `lib/tweet-fetch.test.ts:85` ("a thread outage skips replies and preserves the status fallback")
     asserts exactly this result with no warning.
3. **Reply failures are swallowed.** `fetchFxConversationReplies(...).catch(() => [])` (`tweet-fetch.ts:144`).
   No warning is added, and the snapshot is then cached for about 1 h (`CACHE_TTL_SECONDS` default 3600,
   `cache.ts:ttlMs`).
4. **A deleted parent or the 100-post cap ends the chain silently.** In `fetchFxConversationChain`, a parent
   `not_found` does `break` ("Only a missing parent ends the chain"), and the loop stops at
   `walked.length < 100`. Neither records a gap, so a thread with a deleted middle post renders from the post
   after the gap.
5. **Article atomic blocks are dropped.** In `articleToMarkdown`, every `atomic` block whose entity is not
   `MEDIA` is skipped by `continue` (`article-markdown.ts:64-73`). That likely covers embedded posts and
   dividers. Which entity types X actually sends is inferred; the fixture has only MEDIA.
   There is no placeholder or count.
6. **Unknown block types become plain paragraphs.** Types such as `code-block` fall to the final `else` with
   their style lost (inferred from the code path; no code-block test).
7. **Article preview is shown as the body.**
   - With zero rendered blocks, `article-markdown.ts:87` emits `preview_text` as the body, unmarked.
   - In the syndication fallback, `syndication.ts:mapArticle` turns `preview_text` into a single `unstyled`
     body block. The only signal is the hedged sentence "full articles ... may be limited", and only in JSON.
8. **Scrape fallbacks use heuristics and truncation.**
   - Context.dev: `extractStatusTextFromMarkdown(markdown, id) ?? markdown.slice(0, 2000)`.
   - Firecrawl: the same, with `metadata.description` as an extra fallback.
   - `scrape-text.ts`'s second branch stops after more than 500 characters and filters a fixed skip list that
     includes "Sign in" and "Log in".
   - A login wall or page chrome could therefore be returned as post text (inferred). The author is
     synthesised from the URL handle.
   - Only the fallback-source warning marks this case.
9. **Media fetch failures:** not reported. Media URLs are passed through; unavailable media is not flagged.

**Not present:** any per-post or per-document status enum, a missing-block list, an `is_truncated` field for
long posts, or a "deleted/protected" marker for missing thread members.

### A5. Thread handling

- **Primary source:** the FxTwitter `2/thread/{id}` endpoint (author threads and reply chains). x-md does not
  build threads from `conversation_id` itself.
- **Fallback:** a parent walk via `replying_to.status` / `replying_to_status[0]`
  (`fxtwitter.ts:getParentStatusId`), capped at 100, in root-first order (`walked.reverse()`).
- **Mid-thread URL:**
  - Parents are labelled `parent` and the requested post `post` (`annotateAndDedupe`).
  - Continuations come only from what `2/thread` returns.
  - `context=thread` filters to the focal author (`focalAuthorThread`).
- **Limit:** `limitPostsByRole` keeps the focal post first, then parents nearest the focal post, then
  continuations, then replies. It adds the warning "Thread truncated to N posts."
- **Replies:** the top 10 by likes or recency from `2/conversation`, direct replies only.

### A6. Article handling (X Articles)

- **Source:** the `article` object as FxTwitter returns it, in Draft.js form (`fxtwitter.ts:FxArticle`:
  `content.blocks`, `entityMap`, `media_entities`, `cover_media`).
- **Rendered** (`article-markdown.ts:articleToMarkdown`):
  - title as `##`, a cover image, `header-one`..`header-six`, `blockquote`;
  - `unordered-list-item` and `ordered-list-item` with depth;
  - inline bold, italic and strikethrough, LINK entities (http/https only, via `destination`);
  - atomic MEDIA rendered as images.
- **Dropped:** atomic non-MEDIA entities, which covers embedded posts and any others.
- **Flattened** (inferred): code blocks and tables, which render as plain text.
- **No unknown-block placeholder.**
- **Entry point:** a status URL only. `/i/article/{id}` is rejected (`STATUS_PATH`).
- **Fixture:** `lib/fixtures/article-rich-text.json` holds 6 blocks (2 `unstyled`, 2 `unordered-list-item`,
  1 `blockquote`, 1 `atomic`) and 3 entities (2 LINK, 1 MEDIA). It covers none of the dropped types. It appears
  to be recorded real content: real pbs.twimg.com media URL and media IDs (inferred). Content not copied.
- **History:** issue #27 "Support X articles" (closed 2026-09-10).

### A7. Tests and bench

- **Framework:** Vitest 5 (`package.json` `"test": "vitest --run"`, `vite.config.ts` `test.setupFiles`).
- **Test files:** 68 (54 in `lib/`, 11 in `src/`, 2 in `packages/sdk/test/`, 1 in `skills/browse-x/tests/`).
  Upstreams are mocked (`vi.mocked(...)`), per CONTRIBUTING ("covered by Vitest with mocked upstream responses").
- **Fixtures:** `lib/fixtures/` holds 3 archive JSON files (`archive-v1*.json`, including an `incomplete`
  variant), one article fixture (recorded-looking, see A6) and `import-main.ts`. Most provider tests use inline
  synthetic objects.
- **Relevant tests:**
  - parent-chain integrity (`fxtwitter.test.ts:445,651,704`);
  - hedge ordering (`tweet-fetch.test.ts:157-215`);
  - note_tweet in search (`xsearch-note-tweet.test.ts`);
  - the false-complete case in A4.2 (`tweet-fetch.test.ts:85`).
- **`bench/`:** measures latency and throughput, not conversion fidelity. Results are committed:
  - `RESULTS.md`, `RESULTS-scale.md`, `RESULTS-scale-own-upstream.md`: timeline import throughput with
    "completeness" defined as the share of the union of all runs' posts (2026-09-09).
  - `RESULTS-posts.md`: `/:handle/posts` latency (2026-10-14).
  - `RESULTS-browse-latency.md`: browse handler store round trips (2026-10-13).
  - `cold-status-results.json`: cold status latency before and after.
  - Frontend load and trace scripts.
- **No benchmark of single-post or article content correctness** against ground truth.

### A8. Security posture

- **SSRF:** outbound hosts are fixed constants or env-configured (`FXTWITTER_BASE_URL`, fixed Context.dev,
  Firecrawl and syndication URLs). User input only supplies a validated handle and numeric ID.
  - Context.dev and Firecrawl are asked to scrape `https://x.com/{handle}/status/{id}`, which is built, not
    user-supplied.
  - The converter accepts any `*.vercel.app` or same-origin host, but only to extract handle and ID
    (`parseStatusUrl`). No fetch goes to that host.
  - The browse-x CLI follows one t.co redirect with HEAD.
- **Sanitisation:** article links are restricted to http/https with escaping (`article-markdown.ts:destination`).
  The HTML view escapes Markdown (`converter.ts:htmlMarkdownPage`). Tweet text is not escaped in Markdown
  (`markdown.ts:renderSingleTweet` pushes `tweet.text` raw).
- **Prompt injection:** no explicit note in code or docs. A case-insensitive repo-wide grep of `.md`, `.mdx`,
  `.txt` and `.ts` files for `prompt.injection|untrusted` found nothing.
- **Rate limits:** set in code (`lib/quotas.ts`) and documented in `docs/(api)/reliability.mdx`.
  - `api-ip` 600/60 s, `search-ip` 5/60 s, `search-key` 30/60 s, `account-ip` 10/900 s.
  - `import-ip` 3/h and 5/day, `import-key` 60/15 min, `feedback-ip` 5/10 min.
  - Counters use Redis or Upstash with a memory fallback. The doc says the front door fails open when the store
    is unreachable.
- **Cache:**
  - An in-memory LRU of 500 entries (`cache.ts:MAX_MEMORY_ENTRIES`).
  - An optional disk cache in `CACHE_DIR` (default `.cache/conversions`).
  - A shared Redis `SET ... EX ttl`.
  - Default TTL 3600 s (`CACHE_TTL_SECONDS`), plus CDN caching. The doc says profiles are cached 30 min,
    search 10 min and followers 6 h.
  - Cached responses are shared across callers (doc says, reliability.mdx "Public data and privacy").
- **Logging and telemetry:** PostHog server events (`server-events.ts`) and error tracking
  (`lib/error-tracking.ts`, not read in detail).

### A9. Maintenance signals

- **Last commit in the clone:** 2026-12-01 ("build(deps): keep error tracking working with posthog-node 6.2.0
  (#181)"). GitHub `pushedAt` is 2026-12-07.
- **Activity:** 205 stars and 15 forks; the repo was created 2026-05-26.
- **Contributors** (GitHub API): pc-style 199, dependabot 20, cursoragent 6, mynameistito 6, KTS-o7 4,
  adam00krupa-hub 3, marciob 1, and bots. The work is mostly one maintainer with agent help.
- **Issues** (`gh issue list --state all`, 30):
  - mostly "API key request" (#174, #123, #122, #120, #112, #42);
  - Redis 404 errors (#124, #156, #157);
  - perf and timeouts (#166-#168, fixed by external PRs #169-#171);
  - MCP schema bug (#113);
  - "Support X articles" (#27).
  - None concern completeness status.
- **Contribution process:**
  - `CONTRIBUTING.md` exists. It asks for one change per PR, tests, docs updates, and fixture-style tests for
    provider changes.
  - There is a PR template and CODEOWNERS (`* @pc-style`).
  - The ruleset (AGENTS.md, CLAUDE.md) requires signed commits, the `build` and CodeRabbit checks, and a
    Preview deployment. No approvals are needed.
  - External PRs are accepted and merged (#169, #170, #171 by KTS-o7, merged 2026-11-08).

### A10. Upstream-contribution fit

**Design alignment.** Strong in spirit, partial in practice.

- The code comments explicitly avoid "complete-looking, truncated" threads (`fxtwitter.ts`, `tweet-fetch.ts:151-153`).
- The docs already tell agents to read `warnings`.
- A PR that turns warnings into structured status fits that philosophy.
- **Conflicts:**
  - `tweet-fetch.test.ts:85` encodes a silent single-post fallback as expected behaviour.
  - DECISIONS.md "declined with reason: ... over-deliver, never skip" is about imports, not a conflict.
  - Nothing in DECISIONS.md opposes a status field.

**Files a status PR would touch:**

1. `lib/tweet-fetch.ts` (`FetchResult` gains status and gap records; the swallowed reply `.catch`; the thread-outage
   fallback).
2. `lib/fxtwitter.ts` (`fetchFxConversationChain` records a `not_found` gap and the cap hit).
3. `lib/converter.ts` (`ConvertSuccess`, `renderSnapshot`, `markdownResponse`, a cache-key `v` bump).
4. `lib/markdown.ts` (a notice in the Markdown body).
5. `lib/article-markdown.ts` (an unknown/skipped block placeholder and a preview-only flag).
6. `lib/syndication.ts` (mark the article as preview).
7. `lib/contextdev.ts`, `lib/firecrawl.ts` (mark heuristic extraction).
8. `lib/mcp.ts` (the `x_md_get_post` outputSchema lists required `warnings`).
9. `lib/openapi.ts`, then the regenerated `public/openapi.json` and `packages/sdk/src/**/generated/`, plus a
   changeset.
10. `docs/(api)/posts.mdx`, `responses.mdx`, `reliability.mdx`, `README.md`.
11. Tests: `tweet-fetch.test.ts`, `fxtwitter.test.ts`, `converter.test.ts`, `markdown-output.test.ts`,
    `article-markdown.test.ts`, `mcp.test.ts`, `openapi.test.ts`.

**Effort.** Medium: about 15 files and roughly 300-600 lines (inferred). It is also an additive change to the
v1 response, which the versioning policy allows ("Additive changes ship inside `v1`", README).

**Fit risks:**

- Hosted-first: the CLI and skill call mdfromx.com.
- It depends on FxTwitter and an FxEmbed fork with its own X accounts, and its search uses logged-in session
  cookies, which conflicts with our "never collect X session cookies" invariant if we were to self-host the
  whole thing.
- AGENTS.md asks contributors to "keep provider internals ... out of public prose".
- Commits must be signed.

---

## B. heyjello/x-to-markdown (`953fabe`)

### B1. Licence, manifest and distribution

- **Licence:** MIT, `x-to-markdown@953fabe:LICENSE` ("Copyright (c) 2026 heyjello"). `package.json`
  `"license": "MIT"`.
- **Manifest:** `package.json` name `x-to-markdown` 0.1.0, `bin: bin/x-to-markdown.js`, engines `node >=20`.
- **Dependencies:** 0 runtime dependencies; 2 dev dependencies (`@types/node`, `typescript`).
- **Language and runtime:** TypeScript run directly by Bun. `bin/x-to-markdown.js:runConverter` spawns
  `bun scripts/main.ts` and exits 127 if Bun is missing.
- **Distribution:**
  - npm: `x-to-markdown` 0.1.0 is published, with repository `git+https://github.com/heyjello/x-to-markdown.git`
    (`npm view`).
  - Agent skill: `SKILL.md`, duplicated under `skills/x-to-markdown/`. The scripts in both locations are
    byte-identical (`diff -q` found no differences).
  - Plugin manifests: `.claude-plugin/plugin.json` and `marketplace.json`, `.codex-plugin/plugin.json`,
    `.cursor-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `agents/openai.yaml`.
  - The `x-to-markdown install --platform claude|codex|cursor|all` subcommand copies the skill into user
    directories (`scripts/install-support.mjs`).
  - No MCP server and no hosted API.

### B2. Trace

1. **Arguments.** `scripts/main.ts:parseArgs` takes `--thread`, `--download-media`, `--json`, `-o`.
2. **Input parsing.** `main.ts:parseInput` accepts a bare numeric ID or **any URL** whose path matches
   `^/([A-Za-z0-9_]+)/status(?:es)?/(\d+)`. There is no host check, so any domain is accepted (code does).
   - `/i/article/{id}` is not accepted.
   - `/i/web/status/{id}` is not accepted because of the extra `web` segment.
   - Doc says to paste the status URL, not `/i/article/` (`SKILL.md:20`).
3. **Fetch.** `x-api.ts:fetchTweet` calls `GET https://api.x.com/2/tweets/{id}`.
   - `tweet.fields`: id, text, author_id, conversation_id, created_at, attachments, referenced_tweets, article.
   - `media.fields`: media_key, type, url, preview_image_url, alt_text, variants.
   - Expansions: `author_id`, `attachments.media_keys`, `referenced_tweets.id`,
     `referenced_tweets.id.author_id`. With URL input (`knownUsername`) only
     `attachments.media_keys,referenced_tweets.id` are requested and `user.fields` is omitted, as a cost saving.
4. **Branch on content.**
   - If `tweet.article` is present: `renderArticleMarkdown`.
   - Else if `--thread`: `fetchThread` calls `GET /2/tweets/search/recent?query=conversation_id:{cid} from:{u} to:{u}&max_results=100`.
5. **Render.** `markdown.ts:renderMarkdown` produces YAML frontmatter (`url`, `author`, `authorName`,
   `tweetCount`, `createdAt`, `coverImage`), then `# Thread by @user`, `Source:`, `Tweets: N`, then `## {n}`
   for each post.
6. **Write.** Output goes to `./x-to-markdown/{user}/{id}.md`. `--json` prints only
   `{markdownPath, outputDir, tweetCount, author, rootId}`, not the content (`main.ts:183-190`).
7. **Optional media download.** `media-localizer.ts:localizeMedia`.

### B3. Provider access and credentials

- **Provider:** the official X API v2 only (`API_BASE = "https://api.x.com/2"`). No FxTwitter, scraping,
  cookies or guest tokens.
- **Credential:** `X_BEARER_TOKEN` read from the environment (`x-api.ts:getBearer`) and sent as an
  `authorization: Bearer` header. It is not logged.
  - Error messages include the request path and the first 400 characters of the response body
    (`x-api.ts:call`). The path contains no token.
  - SECURITY.md (doc says): "The token is never logged or written to disk."
- **Note tweets: not requested.** `note_tweet` is absent from `TWEET_FIELDS`. In X API v2, posts longer than
  280 characters return truncated `text` unless `note_tweet` is requested (inferred from public X API v2
  behaviour; not verified against a URL here). So long posts are probably rendered truncated with no signal.
- **Cost logging** (doc and code): stderr prints "cost: $0.005" for URL input and "$0.015" for bare-ID input
  (`main.ts:150`).

### B4. Completeness and status semantics

**No status model exists.** Errors throw and exit 1. Any `errors[]` entry in an X API response aborts the whole
fetch (`x-api.ts:call`, lines 58-61). This is inferred to include partial errors, for example a deleted quoted
post in `includes`.

**False-complete paths:**

1. **Long posts are truncated without warning** (`TWEET_FIELDS` has no `note_tweet`; inferred consequence).
2. **Quoted posts are dropped on URL input.** With `knownUsername`, no user expansion is requested, so `users`
   is empty. `quotedAuthor` is then undefined, `quoted` is never set, and the quote block is omitted entirely
   (`x-api.ts:fetchTweet`, lines 101-118).
   - README:175 (doc says) claims tweets "render the quoted block without the author parenthetical". The code
     contradicts this.
3. **Threads older than 7 days lose their warning.** `search/recent` with no hits returns empty `data`, not an
   error (inferred API behaviour). `fetchThread` then returns `[root]` and no warning is logged, because the
   "Falling back" log is only in the `catch` (`main.ts:160-166`). The output says `tweetCount: 1` / `Tweets: 1`.
   - README:174 (doc says) claims "a warning is logged".
4. **Thread search does not paginate.** There is no `next_token` handling and `max_results` is 100
   (`fetchThread`).
5. **Mid-thread URL:** the requested post is placed first as "root". The real head is excluded by `to:{u}`
   because the head is not a reply, so the output starts mid-thread and is labelled "Thread by" (inferred from
   query semantics).
6. **The author is taken from the URL without checking.** On URL input, `fetchTweet` sets
   `author = { id: tweet.author_id, name: knownUsername, username: knownUsername }` and never compares it with
   the post's real author (`x-api.ts:101-103`).
   - X serves a status under any handle in the path, so a URL with the wrong handle yields frontmatter
     `author`/`authorName` and `Source:` URLs that name the wrong account.
   - With `--thread`, the `from:{wrong} to:{wrong}` query finds nothing, so the output is a silent single post
     (`main.ts:161`). This part is inferred.
   - This is a provenance defect.
7. **Article media are not resolved.** The renderer lists media keys with an explicit note
   (`markdown.ts:205`). This is the one honest gap marker in the repo.
8. **The article body is `plain_text` only**, escaped. Structure is lost; see B6.

### B5. Thread handling

- **Method:** `conversation_id` search over `search/recent`, filtered `from:{author} to:{author}` and sorted by
  `created_at` ascending, with the root prepended (`x-api.ts:fetchThread`).
- **Limits:** a 7-day window (doc says, README:150), 100 results and no pagination.
- **Failure:** `fetchThread` errors fall back to a single post with a stderr log only.
- **Articles:** threads are skipped when the post is an article (`main.ts:156`).

### B6. Article handling

- **Fields used** (`types.ts:V2Article`): `title`, `plain_text`, `preview_text`, `cover_media`,
  `media_entities`, `entities.code`, `entities.tweets`, `entities.urls`, `entities.mentions`.
- **Rendered** (`markdown.ts:renderArticleMarkdown`):
  - title as `#`;
  - `preview_text` as a blockquote when it differs from `plain_text`;
  - `plain_text` lines escaped, so no headings or lists;
  - code blocks gathered into a trailing "## Code blocks" section, out of position;
  - a "## References" list of embedded post URLs and URL texts;
  - a "## Media" list of keys plus a note.
- **Not rendered:** headings, lists, tables, inline images and their positions.
- **No unknown-block concept**, because it works on plain text.
- **No check that `plain_text` is present.** If it is absent, the output is title and byline only, with no
  notice.

### B7. Tests

- **Runner:** `node --test tests/*.test.mjs`.
- **Coverage:** one file, `tests/install-support.test.mjs` (62 lines), which tests only the skill installer.
  Fetch, parse and render have **zero tests** and no fixtures.
- **Benchmark:** none.

### B8. Security posture

- **Media download:** host allowlist `pbs.twimg.com` and `video.twimg.com`, `redirect: "manual"` (3xx is
  refused), a 100 MB cap, a 30 s timeout, files written with mode 0600 and sanitised filenames
  (`media-localizer.ts`). This is good SSRF hygiene for media.
- **API host:** fixed. The input URL host is never fetched.
- **Markdown escaping:** `escapeMarkdownInline` escapes `\`, backticks, `[]()` and `<>` in post text.
- **Prompt injection:** SECURITY.md (doc says) states "Generated Markdown contains attacker-controlled public
  social content. Treat output as untrusted text", and the README has a "threat model" section.
- **Not present:** no cache, no rate limiting and no telemetry. SECURITY.md says "No telemetry is collected".

### B9. Maintenance signals

- **Last commit in the clone:** 2026-09-01 ("docs: add README demo video"). GitHub `pushedAt` is 2026-09-02.
- **Activity:** 0 stars, 0 forks. One contributor (heyjello, 10 commits). Four PRs, all self-merged and
  agent-authored ("[codex]"). No issues.
- **Process:** no CONTRIBUTING file. The CHANGELOG has only 0.1.0.

### B10. Contribution fit

- **Easy:** the code is small, at about 830 lines of TypeScript.
- **A status PR would touch:**
  - `scripts/types.ts` (a status type);
  - `scripts/x-api.ts` (add `note_tweet` and `includes` users on URL input; `next_token` pagination;
    tolerate partial `errors`);
  - `scripts/main.ts` (status in `--json`);
  - `scripts/markdown.ts` (status in frontmatter and notices);
  - the same changes duplicated under `skills/x-to-markdown/scripts/`.
- **No tests or DECISIONS file** to conflict with.
- **Low value:** no users, a dormant three months, and it depends on the paid X API with a 7-day thread limit.
  Better treated as a reference for the official-API path than as an upstream.

---

## C. tweet-md/skill (`11db4db`)

Everything here is **doc says**. The repo has only `LICENSE`, `README.md` and `SKILL.md`, and the service at
https://tweet.md is closed source. Its implementation was not verified.

### C1. Licence and distribution

- **Licence:** MIT, `tweet-md-skill@11db4db:LICENSE` ("Copyright (c) 2026 tweet.md"). This covers the skill
  text only.
- **No package manifest and no code.** Install is `npx skills add tweet-md/skill` or
  `gh skill install tweet-md/skill` (README).
- **Frontmatter:** `name: tweet-md`, `version: 1.8.0`, `license: MIT`.
- **Commercial model:** a hosted, paid API with credits through Stripe (`SKILL.md`, "Credits" and "Checkout").
  Without a key only demo posts work; everything else returns 402.

### C2-C3. Trace and providers (doc says)

- **Routes:** `GET https://tweet.md/{handle}/status/{id}`, `GET https://tweet.md/i/api/convert?url=…`, and
  profile routes.
- **Auth:** an API key `twmd_key_…` via `Authorization: Bearer` **or `?apikey=` in the URL** (SKILL.md
  "Authentication"), so the key can end up in URLs and logs. A browser session cookie is used after Stripe
  checkout.
- **Provider:** "X Articles … are fetched via the X API `article` field on the same status lookup" (SKILL.md "X
  Articles"). That implies the official X API (inferred). The X API is not named for posts.
- **Not supported:** `format=json` is rejected ("No JSON"). Output is Markdown or Obsidian only.

### C4. Completeness signals (doc says)

- **Headers:** `X-Tweetmd-Posts-Returned`, `X-Tweetmd-Thread-Cap` and `X-Tweetmd-Cap-Hit` (when threading is
  on), `X-Tweetmd-Credits-Charged`. These are "never appended to the Markdown body".
- **Metadata section:** `metadata=on` adds trailing "Thread Metadata" / "Article Metadata" sections with "source
  URLs, capture time, and post provenance".
- **Identity fields:** "`Verified: no` means the account is not verified, never 'not fetched'". This is an
  explicit present-vs-unknown rule for identity fields only.
- **Errors:** plain-text bodies; `404` for a post that is unavailable, `503` for upstream or X API failures.
- **Not documented:** any partial or unavailable status for missing thread members, truncated text or unknown
  article blocks.

### C5. Threads (doc says)

- **Modes:** `thread=off | ancestors[-N] | branch[-N] | all[-N]`, cap 2-500, default `branch-5` with a key.
  - `branch` fills ancestors before replies.
  - `all` includes other people's reply branches, oldest first.
- **Cap signal:** the cap-hit header tells the agent to retry with a larger N (SKILL.md "Agent rules" 8).

### C6. Articles (doc says)

"The body keeps its real structure (headings, quotes, lists, inline links/media, code, tables, embedded posts)"
(SKILL.md "X Articles"). Unverifiable. Use the status URL, not `/i/article/`.

### C7-C8. Tests and security

- **Tests:** none in the repo.
- **Security (doc says):** keys are never emailed. Cache defaults to 360 min and is kept "for at least 30 days".
  `cache=0` forces a fresh fetch.

### C9. Maintenance

- **Last commit in the clone:** 2026-11-22 ("document fresh-fetch pricing, media and cache (v1.8.0)").
  `pushedAt` is 2026-11-22.
- **Activity:** 1 star, 1 fork. Contributor: l4r-s (11). PRs: #1 merged (external, JamesClawd, profile
  fetching) and #3 open (external, Hermes loading docs). No issues, no CONTRIBUTING file.

### C10. Contribution fit

Not applicable. The skill is a thin client of a paid closed service, so completeness would have to be built into
the service. This is a direct commercial competitor for "X → Markdown for LLMs". Its differentiators are thread
modes, provenance metadata and a cap-hit header; status semantics are not among them.

---

## Cross-repo comparison (completeness only)

| Capability | x-md | x-to-markdown | tweet.md (doc says) |
| --- | --- | --- | --- |
| Per-result status enum | No | No | Not documented |
| Warnings or notices | `warnings[]` prose, JSON and MCP only | stderr log only | headers (cap hit) |
| Notice in the Markdown body | No (browse pagination only) | Article-media note only | Not documented (headers only) |
| Author checked against the source | Partly: the FxTwitter and syndication author is used; Context.dev and Firecrawl copy the handle from the URL | No (taken from the URL) | Unknown |
| Provider provenance | `source`, `fetched_at`, per-post URL | URL in frontmatter | "Metadata" section |
| Thread gap or deleted-parent marker | No (silent `break`) | No | Not documented |
| Thread-cap signal | Yes (warning) | No | Yes (header) |
| Long-post truncation signal | No (relies on FxTwitter) | No, and `note_tweet` is not requested | Not documented |
| Article unknown-block placeholder | No (non-MEDIA atomic dropped) | No (plain text) | Not documented |
| Preview presented as full body | Yes (syndication, empty blocks) | Possible (inferred) | Unknown |
| Login-wall or scrape text as content | Possible (Context.dev/Firecrawl fallback) | No | Unknown |
| `/i/article/` URL input | No | No | No |
| Cookies or session scraping | Search only (`xsearch.ts`); FxEmbed fork holds its own X accounts | No | Unknown |
