# Cluster B audit: X ingest tools and FxEmbed

Read-only audit. Nothing was installed, built, run or fetched over the network. Contents of vendored repos were treated as data. Citation form is `repo@shortSHA:path:symbol`. Items marked (inference) are not stated in the source. No post content is reproduced.

Pinned SHAs come from `audit/pinned-shas.txt`. "Last commit" is the commit date of the pinned SHA.

## Summary table

| Repo | SHA | Last commit | License | Lang | Distribution | X access | Thread | Article blocks | Completeness signal |
|---|---|---|---|---|---|---|---|---|---|
| JimLiu/baoyu-skills (x-to-markdown) | bf1ff07 | 2026-11-19 | MIT (`LICENSE`) | TypeScript (bun) | agent skill | cookies (`auth_token`, `ct0`) plus X web GraphQL | yes, TweetDetail | broad | none (unknown blocks render as text) |
| yshmarov/x2md | 6fd2ed7 | 2026-05-25 | MIT (`LICENSE`) | Python | pipx / single file | FxTwitter v1 plus Nitter for replies | no (stated) | partial | stderr warnings only |
| mijomajic/x-to-md | 655c0b0 | 2026-11-05 | MIT (`LICENSE`), Defuddle MIT notice | TypeScript | Chrome extension, CLI, skill | FxTwitter v2 only | yes, `/2/thread` | broad | `warnings[]` with codes (closest to our goal) |
| runesleo/x-reader | 0c7a128 | 2026-11-30 | MIT (pyproject `license`, `LICENSE`) | Python | CLI, MCP, skill, hosted | oEmbed, FxTwitter v1, Jina, Playwright with session | marker only, no fetch | none (article body not read) | PASS/PARTIAL/UNKNOWN/FAIL receipt |
| decocereus/xtract | aa7184c | 2026-08-14 | MIT (`LICENSE`) | TypeScript (Next.js) | web app plus CLI script | X guest token plus web GraphQL; oEmbed fallback | no | partial | none |
| kepano/defuddle | aabdc31 | 2026-11-20 | MIT (`LICENSE`) | TypeScript | npm lib, CLI, defuddle.md | rendered DOM; async FxTwitter then oEmbed | DOM only | partial | none |
| thieung/defuddle | e67107f | 2026-04-06 | MIT per README only, no LICENSE file | TypeScript (Cloudflare Worker) | worker | FxTwitter v1 | no | partial | none |
| FxEmbed/FxEmbed | 0b30afb | 2026-12-09 | MIT (`LICENSE.md`) | TypeScript (Cloudflare Worker) | public API plus self-host | X web GraphQL via guest token or pooled logged-in accounts | yes | schema only | `code`, tombstone, nullable `thread` |
| daymade/claude-code-skills (twitter-reader) | 78e4800 | 2026-12-10 | MIT (`LICENSE`) | Python, bash | skill | Jina (key), twitter-cli, FxTwitter | no | text plus images | Jina envelope check |

## Dependency map

- **FxTwitter (api.fxtwitter.com):** yshmarov/x2md (v1 `/{user}/status/{id}`), mijomajic/x-to-md (v2 `/2/status`, `/2/thread`, `/2/profile/{h}/articles`), runesleo/x-reader (tier 1 probe and tier 2), kepano/defuddle (async path), thieung/defuddle, daymade twitter-reader (documented preferred path in SKILL.md).
- **X web GraphQL with cookies:** baoyu-skills (user's `auth_token` and `ct0`); x-reader tier 5 (Playwright saved session; optional cookie forwarding to Jina behind `X_READER_ALLOW_EXTERNAL_SESSION_COOKIES=1`); daymade via twitter-cli (inference: the repo does not show its auth, and a CHANGELOG line mentions "authenticated twitter-cli").
- **X web GraphQL with guest token:** decocereus/xtract directly; FxEmbed upstream (so every FxTwitter consumer depends on it transitively).
- **Jina Reader (r.jina.ai):** x-reader (article and generic tiers), daymade twitter-reader (key required).
- **publish.twitter.com/oembed:** x-reader tier 1, xtract fallback, defuddle fallback.
- **Nitter mirrors:** x2md for top replies only.
- **Official X API:** nobody in this cluster. FxEmbed's `TWITTER_API_ROOT` is `https://api.x.com`, but it calls the web GraphQL surface with the public web bearer token, not a developer-keyed official API (FxEmbed@0b30afb:src/constants.ts, packages/atmosphere/src/providers/twitter/fetch.ts).

Single point of failure: almost the whole cluster rests on FxEmbed, which rests on X's undocumented web GraphQL and guest or account sessions. The public web bearer token is embedded in xtract and FxEmbed constants. Do not copy it.

---

## JimLiu/baoyu-skills, skills/baoyu-danger-x-to-markdown

- **License:** MIT, `LICENSE` at repo root. Skill version 1.117.3 (`SKILL.md`).
- **Language and distribution:** TypeScript run with bun or `npx -y bun`. Agent skill (no npm package).
- **X access (RECORD ONLY, NOT TO ADOPT):** reverse-engineered web API. `SKILL.md` has a consent and disclaimer gate. Auth is `X_AUTH_TOKEN` and `X_CT0` env vars, else Chrome login with cached cookies (`scripts/cookies.ts`, `cookie-file.ts`). Headers are built from the cookie map and bearer token (`scripts/http.ts:buildRequestHeaders`, `X_BEARER_TOKEN` override in `graphql.ts`).
- **Endpoints:** `https://x.com/i/api/graphql/{queryId}/TweetResultByRestId`, `/TweetDetail`, `/ArticleEntityResultByRestId` (`scripts/graphql.ts` lines ~218, 266, 320). Query IDs and feature switches are scraped from X's JS bundles on `abs.twimg.com` (`bundle.TwitterArticles.*.js`, `api.*.js`, `main.*.js`), with hard-coded fallback IDs (`constants.ts:FALLBACK_QUERY_ID`, `FALLBACK_TWEET_QUERY_ID`, `FALLBACK_TWEET_DETAIL_QUERY_ID`). This is the fragility profile of scraping.
- **Thread handling:** `scripts/thread.ts` walks `TweetDetail` instructions, filters by `conversation_id_str` and self-reply, climbs `in_reply_to_status_id_str` to the root, and handles `ShowMore` / `ShowMoreThreads` / `Bottom` cursors. `thread-markdown.ts` renders it. Front matter has `tweetCount`.
- **Article block coverage** (`scripts/markdown.ts:formatArticleMarkdown`): `unstyled`, `header-one` to `header-six`, `blockquote`, `code-block`, `unordered-list-item`, `ordered-list-item`, `atomic`. Atomic blocks resolve entities of type `TWEET` (collectTweetLines, quote), `MARKDOWN` (code fences), `MEDIA` and `IMAGE` (images and video poster plus link), and `LINK`. Trailing media block for videos not placed inline. Placeholder text `XIMGPH_n` is dropped. Referenced tweets are fetched (`referenced-tweets.ts`), and on failure a bare `https://x.com/i/web/status/{id}` link is used with a log line only.
- **Completeness and error signaling:** none in output. `hasArticleContent` accepts an article with only `preview_text` as content (`tweet-article.ts:hasArticleContent`), so a preview-only article could be emitted as full (inference from code path). Unknown block types fall into the default branch and render as plain paragraphs. Unresolved entities are silently skipped. No status field, no missing-block list.
- **Tests and fixtures:** `scripts/markdown.test.ts`, 4 node:test cases (MARKDOWN atomic, video poster plus link, trailing media, cover). All inline objects. No fixtures dir, no thread or GraphQL tests.
- **Ideas to re-implement independently:** atomic-entity to block mapping (TWEET, MARKDOWN, MEDIA, LINK) as the checklist of block kinds to cover; code fence length escalation; trailing-media handling for video; thread reconstruction rule (same conversation, self-reply chain to the root, cursor expansion) as a spec of what "thread scope" means.
- **Do not copy:** cookie or Chrome-profile access, bundle scraping for query IDs, embedded bearer default, silent default-to-paragraph, silent failure on referenced tweets.

## yshmarov/x2md

- **License:** MIT (`LICENSE`; `pyproject.toml` `license = { file = "LICENSE" }`). Python 3.9+, single file `x2md.py` (368 lines), stdlib plus `curl`. Distribution: pipx from git or curl the file.
- **Providers:** `https://api.fxtwitter.com/{user}/status/{id}` (v1, reads `data["tweet"]`, checks `code == 200`) (`x2md.py:fetch_tweet`). Replies: `curl` against a list of Nitter instances (`NITTER_INSTANCES`, `fetch_top_replies`) scraping HTML. No API key or login.
- **Thread handling:** none. The README says a thread root yields only the root post.
- **Article blocks** (`render_article`): atomic with MEDIA only, `header-two`, `header-three`, unordered and ordered list items (every ordered item rendered as `1.`), everything else as paragraphs. No inline styles, links, code, quotes, tweet embeds, or `header-one`. Unknown types are dropped into paragraph text; non-MEDIA atomic entities vanish.
- **Signals:** exit on HTTP error or `code != 200` with the upstream error body. Replies failure prints a stderr warning (suppressed by `--quiet`). Frontmatter has `saved_via`. Nothing about content completeness.
- **Tests:** none. No fixtures.
- **Ideas:** `saved_via` provenance line in front matter; replies explicitly separated from the post body.
- **Do not copy:** Nitter scraping, silent loss of unsupported blocks, ordered list numbering.

## mijomajic/x-to-md (closest to our differentiator)

- **License:** MIT (`LICENSE`). `THIRD_PARTY_NOTICES.md` states parts of `src/lib/x.ts` and `markdown.ts` are adapted from kepano/defuddle `src/extractors/x-oembed.ts` at commit 6a0f472 (MIT, notice included). Treat as derived work when comparing; our own code must not be derived from it.
- **Language and distribution:** TypeScript, Node 22+. Chrome extension (WXT), CLI (`dist/cli.mjs`), skill `skills/read-x-articles/SKILL.md`. `package.json` `private: true`, so not on npm.
- **Providers:** FxTwitter only (`src/lib/x.ts:requestJson`, `https://api.fxtwitter.com/${path}` with `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`). Paths: `{user}/status/{id}` and `status/{id}` for articles, `2/profile/{user}/articles?count=100&cursor=` to resolve a true article ID to its publishing post (max 3 pages, `fetchArticle`/`resolveArticle`), `2/status/{id}` and `2/thread/{id}` for posts (`src/lib/post.ts:fetchDocument`, `parsePostResponse`).
- **Access method:** FxTwitter (no X credentials on the client). Fragility inherits FxEmbed's.
- **Thread handling:** `--no-thread` flag. Default fetches `2/thread/{id}`, keeps only items by the same author, requires that the requested post appears in the list, deduplicates by id. If those checks fail it silently falls back to a single post and sets `kind: "post"` (`parsePostResponse`). It does not say that a thread was expected but not available (inference: this is a gap relative to our design).
- **Article block coverage** (`src/lib/markdown.ts`): headings, nested lists via `depth`, blockquote, code and MARKDOWN entity to code fence with longer fence on embedded backticks, inline styles with crossing bold and italic handling, links and mentions, UTF-16 range repair after emoji and surrogate pairs, DIVIDER entity as a rule, TWEET entity as link-only, MEDIA with captions and best MP4, cover. Unknown entity or missing entity yields `[Unsupported embed]` plus a warning.
- **Completeness and error signaling (quote field names):**
  - JSON output: `schemaVersion`, `ok`, `kind`, `title`, `author`, `published`, `source`, `markdown`, `wordCount`, `posts`, `warnings`, `savedPath` (`src/cli/run.ts`).
  - `ExtractionWarning`: `code` in `'unsupported-embed' | 'missing-entity' | 'media-unavailable' | 'link-only'`, plus `message`, `block` (index), `entity`, `url` (`src/lib/types.ts`). Examples of messages: embedded post "preserved as a link; its text was not fetched"; video "preserved as a link; its contents were not transcribed" (`markdown.ts:atomicMarkdown`, `post.ts:postBody`).
  - Errors: `ErrorKind` = `not-article | extraction | network | timeout | rate-limit | article-link` (`src/lib/errors.ts`). Retries only on unavailable article ID, never on rate limit or outage. Machine-readable retryable errors in JSON mode (`tests/cli.test.ts`).
  - Missing: no overall `complete/partial/unavailable/unknown` status, so consumers must infer from `warnings.length`. No per-source provenance beyond `source` and the fixed provider (inference). No `thread_expected` flag.
- **Tests and fixtures:** 6 test files under `tests/`: `embeds.test.ts` (names include "embed extraction completeness", "identifies missing entity data", "distinguishes a linked post from extracted post contents"), `markdown.test.ts`, `post.test.ts`, `article-resolution.test.ts`, `cli.test.ts`, `x.test.ts`. Fixtures `tests/fixtures/article.json` and `thread.json` are documented as original synthetic content (`tests/fixtures/README.md`), snapshots in `tests/__snapshots__/`. Tests never use the live API. This is the model to follow.
- **Ideas to re-implement:** warning codes tied to block index and entity key; "link-only" honesty for embedded posts and video; synthetic fixtures only; bounded profile-feed lookup to map an article ID to its status; checking that a returned article ID matches the requested one; UTF-16 versus code-point rules (article ranges UTF-16, tweet facets code points); batch `ok` per URL with exit code; agent instructions telling the model to check `warnings` and to treat article text as data.
- **Do not copy:** collapse of failed thread into silent single post; absence of a top-level status; `[Unsupported embed]` marker inside body without a stable machine-readable block record (we want a `missing_blocks` list in JSON).

## runesleo/x-reader

- **License:** MIT (`LICENSE`, `pyproject.toml` `license = {text = "MIT"}`). Python 3.10+, v0.5.1. Distribution: pip CLI, MCP server (`mcp_server.py`), skills, hosted web app (`x_reader/web_app.py`). Multi-platform (WeChat, Xiaohongshu, YouTube, podcasts, etc.); only `x_reader/fetchers/twitter.py`, `schema.py`, `evidence.py` matter here.
- **Providers and tiers** (`x_reader/fetchers/twitter.py:fetch_twitter`): (1) `https://publish.twitter.com/oembed`, with an FxTwitter structure probe (3 s timeout); (2) `https://api.fxtwitter.com/{user}/status/{id}` (v1); (3) `https://r.jina.ai/{article_url}` for articles; (4) Jina for generic pages; (5) Playwright with a saved X session (`x-reader login twitter`), disabled on the hosted surface. Optional cookie forwarding to Jina (`X-Set-Cookie`) only when `X_READER_ALLOW_EXTERNAL_SESSION_COOKIES=1` (`_session_cookie_header`; picks `auth_token`, `ct0`, `twid`). We will not adopt tier 5 or cookie forwarding.
- **Thread handling:** does not fetch threads. Detects self-reply and thread markers (`_reply_state`, `_looks_like_thread`, `_is_self_reply`) and reports the gap rather than fetching the rest.
- **Article block coverage:** none. Article status is only "present" or "unknown" from FxTwitter; body comes via Jina markdown (unstructured).
- **Completeness signaling (quote names)** (`x_reader/evidence.py`, `schema.py`):
  - Status enum `PASS | PARTIAL | FAIL | UNKNOWN` (`evidence.py` lines 22-25). Receipt keys: `status`, `reason_code`, `evidence`, `components`, `requested_url`, `canonical_url`, `source_type`, `title`, `fetched_at`, `content_chars`, `fetch_method`, `media_status` (`build_receipt`). `failure_receipt` for no payload.
  - Per-layer extra fields: `structure_status` (`verified`/`unknown`), `quote_status` (`none/read/media_unread/incomplete/unknown`), `poll_status`, `article_status`, `media_status` (`present/none/unknown`), `post_id_verified`, `thread_marker`.
  - Reason codes seen: `source_complete`, `attached_media_unread`, `media_presence_unknown`, `quoted_post_incomplete`, `poll_unread`, `article_body_unread`, `thread_continuation_unread`, `post_structure_unverified`, `post_identity_unverified`, `thin_article_body`, `paywall_or_teaser`, `auth_required`, `challenge_or_error`, `source_unavailable`, `possible_access_wall`.
  - Design principle visible in comments: a present-but-null layer is a "damaged layer", not proof of "none" (`_media_status_from_fxtwitter`, `_structure_from_fxtwitter`). Text from a source that cannot be tied to the requested post ID is UNKNOWN.
- **Tests:** `tests/test_twitter_fetcher.py` (20 tests), `tests/test_evidence.py` (40), plus `benchmarks/moat`. Other tests are not X-specific.
- **Ideas to re-implement:** a four-valued status with machine-readable reason codes and per-component statuses; verifying post ID matches the request; treating absent versus null differently; recording `fetch_method` as provenance; refusing PASS when thread markers or unread layers exist; hosted-mode ban on sessions.
- **Do not copy:** tiered fallback that silently moves from structured data to generic Jina text (it does label `fetch_method`, which is good); Playwright session tier; cookie forwarding; heuristic thread detection by emoji or "1/" patterns as a source of truth (use only as a hint, mark inference).
- Caveat: x-reader never renders article blocks, so its "complete" PASS for articles relies on text length and wall heuristics, not block accounting.

## decocereus/xtract

- **License:** MIT (`LICENSE`). Next.js 16 web app plus `scripts/extract.ts` CLI. v0.1.0. Distribution: web app and local script.
- **X access:** guest token. `POST https://api.twitter.com/1.1/guest/activate.json` with the public web bearer token embedded in `src/lib/extract/x-guest-session.ts`, then `https://x.com/i/api/graphql/{id}/TweetResultByRestId` with `x-guest-token` (`src/lib/extract/index.ts:fetchXWebTweetResult`). Fallback `https://publish.x.com/oembed` (`extractXOEmbedFallback`). Same fragility as FxEmbed's guest path but called directly by the app.
- **Thread handling:** none.
- **Article blocks** (`renderXArticleBlock`): `header-one` to `header-three`, lists (all ordered items as `1.`), blockquote, default as text; bold and italic by `inlineStyleRanges` using string offsets (not UTF-16 safe, inference). Atomic blocks are dropped (`block.type === "atomic" || !text` returns null), so images, code, embedded posts, dividers vanish. Empty block list falls back to `plain_text`.
- **Signals:** `ok: true/false` with a message (`ExtractResponse`); `ExtractError` with HTTP status. No completeness field, no missing-block report. oEmbed fallback is not labelled in output.
- **Tests:** only `x-guest-session.test.ts` (4 tests). No fixtures for article rendering.
- **Do not copy:** embedded bearer token, dropping atomic blocks, unlabelled oEmbed downgrade (oEmbed truncates long posts).

## kepano/defuddle

- **License:** MIT (`LICENSE`, Steph Ango). TypeScript. Distribution: npm library, CLI, and the defuddle.md service (`website/`).
- **X extractors** (`src/extractor-registry.ts` registers in order): `XArticleExtractor` (`src/extractors/x-article.ts`, DOM selectors such as `twitterArticleRichTextView`), `TwitterExtractor` (`twitter.ts`, DOM of a rendered timeline, includes thread and replies), `XOembedExtractor` (`x-oembed.ts`, async network path).
- **How X HTML is handled:** the DOM extractors need a rendered page (data-testid selectors), which a plain server fetch of X does not provide. When no `article[data-testid="tweet"]` exists and the runtime is not a browser window, `prefersAsync()` selects the network path: `https://api.fxtwitter.com/{user}/status/{id}` first (UA string identifying Defuddle), on any failure return null and fall back to `https://publish.twitter.com/oembed?url=...&omit_script=true` (`x-oembed.ts:extractAsync`, `tryExtractFxTwitter`, `extractOembed`). The oEmbed comment says it "truncates long tweets". The downgrade is silent (no field in the result says which source produced it) (inference from the returned `ExtractorResult` shape).
- **Thread handling:** DOM path only. Thread is consecutive self-replies at the top of the timeline until a different author appears (`twitter.ts` thread/reply classification). Network path returns "only the single main tweet" (code comment).
- **Article blocks (network path)** (`x-oembed.ts:renderBlock`, `renderAtomicBlock`): `unstyled`, `header-two`, `header-three`, lists, `atomic` with MEDIA (incl. best MP4 by bit rate) and MARKDOWN (code), inline styles and links, surrogate pair index fixes (`tests/x-oembed-surrogates.test.ts`). Atomic with no entity ranges or unknown entity type returns an empty string (silent drop). Other block types default to paragraph.
- **Tests and fixtures:** `tests/fixtures/general--x.com-article.html`, `general--x.com-article-2026-02-13.html`, `general--x.com-status-2026-11-19.html` with `tests/expected/`; `twitter-linkedom.test.ts`, `x-oembed-surrogates.test.ts`, `preferred-async.test.ts`, `degraded-fallback.test.ts`, `extractor-timeouts.test.ts`. Fixtures are saved real X pages (third-party content; we should not copy them).
- **Ideas:** index-unit rules for FxTwitter facets; sync versus async preference logic; extractor registry pattern; thread-ends-at-first-other-author rule.
- **Do not copy:** silent fallback chain; empty-string drop of unknown atomic entities; storing third-party page captures as fixtures.

## thieung/defuddle

- **License:** README line "## License / MIT" only. No `LICENSE` file and no `license` field in `package.json` (`defuddle-worker`, private). Treat as unlicensed for reuse until a file exists (our rule: license file required).
- **What it is:** Cloudflare Worker wrapper, single commit by Thieu Nguyen (2026-04-06). It is not a fork of the extractor code above (uses its own `src/x-twitter-*.ts` modules).
- **Provider:** `https://api.fxtwitter.com/{user}/status/{id}` v1 (`src/x-twitter-fetcher.ts:fetchTweetData`); throws on non-OK or missing `tweet`.
- **Output:** Markdown with reply-to line, cover, Draft.js blocks via `draftjs-to-markdown-converter.ts` (`header-one` to `three`, lists, blockquote, `code-block`, atomic media resolving), media, quote, poll, Community Note callout, engagement counts.
- **Thread:** none (single status). No signals beyond thrown errors. Tests: one `test/index.spec.ts`.
- **Ideas:** community note rendering; poll and quote rendering as separate sections. Do not copy any code (no license file).

## FxEmbed/FxEmbed

- **License:** MIT, `LICENSE.md` ("Copyright (c) 2022-2026 dangered wolf and FxEmbed contributors"). `package.json` `license: MIT`. TypeScript on Cloudflare Workers, v2.0.0.
- **Terms and policy files:** no `TERMS`, `PRIVACY` or acceptable-use file at the repo root. Policy lives in docs and code:
  - `docs/src/content/docs/api/introduction.mdx`: v2 rate limit "1000 requests per minute ... per IP"; suggests self-hosting for more.
  - `src/realms/api/router.ts` middleware: a request with no `User-Agent` header gets HTTP 401 with a message asking for an identifying UA, stating they do not track requested data and may block unidentifiable heavy senders. Defuddle and others send UA strings; x2md sends `x2md/<ver>`.
  - `docs/.../deployment/credentials.mdx`: the hosted service works best with X account credentials ("authToken" from `auth_token` cookie, "csrfToken" from `ct0`); without them lower rate limits and no NSFW posts. Credentials can be encrypted and pushed to R2 (`credentials:encrypt`, `credentials:push`). `credentials.example.json` is shipped.
  - No SLA or availability promise found. No statement on rights to X content. Rights risk (inference, not asserted by the repo): the hosted API is a third party that may read X through pooled logged-in account sessions, so we have no clear grant to depend on it.
- **How it gets data from X:** `packages/atmosphere/src/providers/twitter/fetch.ts`.
  - Guest path: `POST {apiRoot}/1.1/guest/activate.json` with a public bearer token, cached for `guestTokenMaxAge`, then `x-guest-token` header and `guest_id*` cookies on GraphQL calls. `TWITTER_API_ROOT = https://api.x.com`, `GUEST_BEARER_TOKEN` in `src/constants.ts`.
  - Account path ("elongator"/account proxy): when `CREDENTIAL_KEY` and bundled accounts exist, requests go through pooled logged-in sessions (`x-twitter-auth-type: OAuth2Session`, `proxyTwitterRequest`), or via an external `twitterProxy` binding. Falls back to guest on no credentials. The `AGENTS.md` lists transports `public | anonymous-proxy | proxy-relay | authenticated`.
  - GraphQL operations: `TweetResultByRestId`, `TweetDetail` (plus a captured iPhone ConversationTimeline query for higher rate limit), with feature flags including `articles_api_enabled`, `withArticleRichContentState` (`graphql/queries.ts`, `graphql/features.ts`). Request balancing between TweetDetail and ConversationTimeline at 1:3 (`conversation.ts` comment).
  - Rights and fragility: depends on undocumented web GraphQL, public web bearer, guest tokens, and possibly pooled cookies. Any change at X breaks all downstream tools at once.
- **API routes** (`src/realms/api/routes.ts`, `router.ts`, base `https://api.fxtwitter.com`; OpenAPI at `/2/openapi.json`, spec snapshot `docs/specs/fxtwitter-openapi.json`):
  - Status: `GET /2/status/{id}`; legacy `GET /{handle}/status/{id}[/{lang}]` and `/status/{id}` (v1, response key `tweet`, used by x2md, x-reader, defuddle). v2 returns `{code, status, thread, author}`.
  - Thread: `GET /2/thread/{id}` ("Same as /2/status/{id} but includes the conversation thread when available").
  - Conversation: `GET /2/conversation/{id}` (thread to the root plus replies; query `ranking_mode=likes|recency`, `cursor`; response adds `replies`, `cursor.bottom`).
  - Article: no dedicated article-fetch route. Article content arrives as `status.article` on the status or thread payload (v1 `tweet.article`). Twitter realm router also accepts `/{handle}/article/{id}` for embeds (`src/realms/twitter/router.ts`). List articles: `GET /2/profile/{handle}/articles` with `cursor`. Other routes: profile, about, statuses, media, followers, following, search (can be disabled), typeahead, trends, `/2/status/{id}/reposts`, `/quotes`.
  - Query params: `lang`, `about_account`.
- **Article response type** (`packages/atmosphere/src/types/api-schemas.ts:TwitterArticleSchema`): `id`, `title`, `preview_text`, `created_at`, `modified_at?`, `cover_media`, `content: {blocks[], entityMap[]}`, `media_entities[]`. Block: `key`, `type` (free string), `text`, `data`, `entityRanges[{key,offset,length}]`, `inlineStyleRanges[{style,offset,length}]`. Entity union in the schema: `MARKDOWN` (`data.markdown`), `MEDIA` (`data.mediaItems[{mediaId,localMediaId,mediaCategory}]`), `TWEET` (`data.tweetId`). Note that mijomajic and baoyu also handle `LINK` and `DIVIDER` entities which the zod schema does not list, so the schema understates real payload variety (inference: tools were observed handling them; the schema could be strict or loose at runtime).
- **Block types seen in consumers (not enumerated by FxEmbed):** `unstyled`, `header-one..six`, `blockquote`, `code-block`, `ordered-list-item`, `unordered-list-item`, `atomic`.
- **Status response and honesty signals:** `code` mirrors HTTP (`200/401/404/500`). `status` is the focal post or a `tombstone` object `{type:'tombstone', provider, reason: deleted|suspended|private|blocked|unavailable, message, id?, url?}` (`APIStatusTombstoneSchema`). Quotes and thread items can be tombstones. `thread` is `nullable`. Observed in `conversation.ts:constructTwitterThread`: when thread was requested but TweetDetail is not available (no account proxy, or the call failed), it returns `code: 200, status: <post>, thread: null`. So a 200 with `thread: null` does not distinguish "single post" from "thread could not be fetched" (inference from lines ~1032-1058). There is no `truncated`, `complete` or `partial` field, no source/provenance field, and no per-block error list. Article payload has no marker for blocks that could not be rendered upstream.
- **Tests:** vitest in Miniflare with mocks, `test/api.status.test.ts`, `api.profileArticles.test.ts`, `tombstones.test.ts`, `twitterProxyErrors.test.ts`, `transportFallbacks.test.ts`, `twitter.feeds.test.ts`, etc. Fixtures in `test/fixtures/xweb` are captures of X web JS/HTML.
- **Ideas:** tombstone reasons as a closed enum for the `unavailable` side of our status; `code` mirroring; `/2/conversation` shape as the reference for thread scope (thread chain to root vs replies); numeric-ID validation; UA requirement to respect.
- **Do not copy:** guest bearer constants; account pooling; reliance on thread null semantics.

## daymade/claude-code-skills, twitter-reader

- **License:** MIT (`LICENSE`, 2025 daymade), repo-level. The skill is `twitter-reader/` (`SKILL.md` 239 lines, `scripts/fetch_article.py`, `fetch_tweet.py`, `fetch_tweets.sh`). No tests for this skill (grep of `tests/`).
- **Providers:** `https://r.jina.ai/{url}` with `JINA_API_KEY` for simple mode; `twitter-cli` (`uv run --with twitter-cli twitter article <url>`) for article metadata and text; SKILL.md prefers `api.fxtwitter.com/<user>/status/<id>` for text and for articles (`tweet.article` with `content.blocks` and `entityMap`) and recommends fallback to the script only for image download or missing engagement fields. X access of twitter-cli is not shown in this repo (inference: likely browser-session based; one CHANGELOG line mentions "authenticated `twitter-cli`").
- **How it validates Jina output:** a response is accepted only if it contains the literal marker `Markdown Content:` (`fetch_article.py:JINA_MARKER`, `fetch_tweet.py`, `fetch_tweets.sh`). SKILL.md explains why: refusals arrive as HTTP 200 with a JSON envelope (`code` 403 `AbuseAlleviationError` for blocked anonymous access, `code` 402 `InsufficientBalanceError`), so `curl --fail` does not catch them. On refusal `fetch_article.py` warns on stderr, keeps twitter-cli text and reports `Images: 0`; `fetch_tweet.py` raises without writing the file; the shell script exits non-zero.
- **Thread:** not handled (`replies` is a count, per SKILL.md).
- **Notable ideas:** never trust HTTP 200 from a proxy reader, require a positive marker; fail without writing output; "round number is a reason to look closer" (stop on the platform's own cursor signal, not on a count), which supports our thread-scope rule.
- **Do not copy:** twitter-cli dependency, Jina key flow, silent degradation to text without images (it warns but still saves).

---

## Cross-cutting findings

1. **Honest completeness signaling exists in two partial forms, no full one.** mijomajic/x-to-md has block-level warnings with codes, entity-level provenance of what was link-only. runesleo/x-reader has a four-valued receipt with reason codes and components, but no article block accounting. Neither emits a `thread_scope` (requested root, expected versus fetched posts, how scope was determined), nor `missing_blocks[]` with block types as structured JSON beyond mijomajic's warnings. Gap confirmed for the differentiator.
2. **Silent degradations found:** baoyu (unknown blocks to paragraph, preview-only counts as content), x2md (unsupported blocks dropped), xtract (atomic dropped, oEmbed downgrade unlabelled), defuddle (unknown atomic dropped, fallback chain unlabelled), mijomajic (failed thread becomes single post without a flag), FxEmbed (`thread: null` with 200 on unavailable thread data).
3. **Source-of-truth risk:** all structured article extraction is Draft.js `content_state` from X web GraphQL, either direct (baoyu, xtract with guest) or through FxTwitter. There is no official-API path for article bodies in this cluster.
4. **Entity types actually handled by tools:** `MEDIA`, `MARKDOWN`, `TWEET`, `LINK`, `DIVIDER`. FxEmbed's schema lists three. The block-type list is open-ended, so our design should treat any unseen `type` as a reported missing block, not a paragraph.
5. **Fixture hygiene:** mijomajic uses synthetic fixtures with an explicit no-author-content policy; defuddle and FxEmbed store captured X pages. Use the mijomajic approach.
