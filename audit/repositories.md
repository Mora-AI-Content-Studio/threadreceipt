# Repository audit

Audited 2026-12-09. Shallow clones in `audit/vendor/` (gitignored), SHAs in `audit/pinned-shas.txt`. Code was read,
never installed or run. Detailed notes, with `file:symbol` citations, are in `audit/notes/cluster-{a,b,c}.md`.
Evidence labels: **doc** (README or docs claim), **code** (read at the SHA), **measured** (run in
`audit/baseline-results.json` or seen in the site walks in `audit/web-walks.md`).

## Direct competitors

| Repo | SHA | Licence | Access to X | Completeness signal | What we take | What we don't copy |
|---|---|---|---|---|---|---|
| pc-style/x-md (mdfromx.com) | 2fc67fd | MIT | FxTwitter, then syndication CDN, then paid Context.dev/Firecrawl (code). Search uses session cookies (code) | Free-text `warnings[]` in JSON only; none in Markdown (code). Silent single post on thread outage (`lib/tweet-fetch.test.ts`, code); preview text shown as body when article blocks are missing (`lib/article-markdown.ts:87`, code) | URL-swap UX, RFC 9457 errors, `llms.txt`, per-post `Source:` lines, role labels (Post/Reply) | FxTwitter dependency, cookie search, default reply mixing, silent fallbacks |
| heyjello/x-to-markdown | 953fabe | MIT | Official X API v2, bearer token (code) | None. Long posts likely truncated (no `note_tweet`), quoted posts dropped on URL input, old threads become one post labelled `tweetCount: 1` (code) | Proof that an official-API skill is small (~830 lines); reads `article.plain_text` (code) | Flat article rendering, no tests of fetch or render |
| tweet-md/skill (tweet.md) | 11db4db | MIT (skill only; service closed) | Says X API (doc) | Thread-cap header only (doc) | Credit pricing as a reference point ($7 per 200 credits, measured on site) | n/a |
| Xtracticle (xtracticle.com) | blocked | n/a | FxTwitter, stated on its own site (measured) | None; good error page for missing posts (measured) | Format choice (MD, PDF, EPUB), word count, clear missing-post message | Upsell inside error states |
| mijomajic/x-to-md | 655c0b0 | MIT (part derived from defuddle, notice kept) | FxTwitter v2 (code) | Block-level `warnings[]` with codes `unsupported-embed`, `missing-entity`, `media-unavailable`, `link-only`; no top-level status; failed thread silently becomes one post (code) | Warning codes tied to block index; synthetic-only fixtures; UTF-16 range rules | Silent thread downgrade |
| runesleo/x-reader | 0c7a128 | MIT | oEmbed, FxTwitter, Jina, Playwright session (code) | `PASS/PARTIAL/UNKNOWN/FAIL` receipt with reason codes (`article_body_unread`, `thread_continuation_unread`, ...) (code) | Four-valued status with reason codes; "null layer is damaged, not none"; post-ID verification | Session tier, cookie forwarding, heuristic thread detection as truth |
| JimLiu/baoyu-skills (x-to-markdown) | bf1ff07 | MIT | X web GraphQL with the user's cookies (code) | None; preview-only article accepted as content (code, inferred path) | Checklist of article block and entity kinds | All access code |
| decocereus/xtract | aa7184c | MIT | Guest-token GraphQL directly (code) | None; atomic blocks dropped (code) | Nothing | Embedded web bearer token |
| yshmarov/x2md | 6fd2ed7 | MIT | FxTwitter v1, Nitter for replies (code) | stderr warnings only (code) | `saved_via` provenance line | Nitter scraping |
| kepano/defuddle | aabdc31 | MIT | Rendered DOM, else FxTwitter then oEmbed, silently (code) | None | DOM article extractor as a reference for a future "import a saved page" path | Silent fallback chain, captured third-party fixtures |
| thieung/defuddle | e67107f | none (README says MIT, no file) | FxTwitter v1 (code) | None | Nothing (no licence file) | Everything |
| daymade twitter-reader | 78e4800 | MIT | Jina (key), twitter-cli, FxTwitter (doc) | Accepts Jina output containing `Markdown Content:` (code). The keyless login page Jina returned for an `/i/article/` URL contains that marker (measured), so the check would accept it (inference: daymade's path sends a Jina key, which was not tested) | "Never trust HTTP 200 from a reader" | The marker check as a completeness test |
| zendegani/XClipper | f70ad7d | PolyForm Noncommercial 1.0.0 (not open source; commercial use needs a paid licence) | Browser extension that replays X's internal GraphQL (`TweetDetail`) requests observed in the user's logged-in session (`src/background/resolve-video.ts`, code) | None found at overall level (code grep) | Evidence that a "save what I'm viewing" extension has users (85 stars) | Everything; licence forbids reuse beyond noncommercial |

## Providers and infrastructure

| Repo | SHA | Licence | Finding |
|---|---|---|---|
| FxEmbed/FxEmbed (api.fxtwitter.com) | 0b30afb | MIT | Reads X through guest tokens and a hard-coded web bearer (`src/constants.ts`, `packages/atmosphere/src/providers/twitter/fetch.ts`), or pooled logged-in sessions (code, verified by the lead). No terms, no SLA (doc). Cluster B read a 200 with `thread: null` when thread data was unavailable; the cold review could not confirm it (the twitter provider's `thread: null` paths return 404 or 401), so treat as unconfirmed. Nearly every free tool depends on it. |
| jina-ai/reader | a9c8d46 | Apache-2.0 | No X handling in the OSS branch; hosted service differs (code). Keyless calls returned HTTP 200 for a login page and for X's "page doesn't exist" page (measured, 2 of 9 inputs). |
| firecrawl/firecrawl | 5c5c35e | AGPL-3.0 (SDKs MIT) | No X extractor in OSS. Hosted routes X to paid licensed third-party data (code, doc). |
| firecrawl/firecrawl-mcp-server | aac217a | MIT | 40+ tools; counter-example for MCP surface size. Uses `@modelcontextprotocol/server` 2.4.0. |
| xdevplatform/xmcp (X's official MCP) | 63d3436 | none in tree | FastMCP server that generates its tools from `https://api.x.com/2/openapi.json` (`server.py:create_mcp`, `load_openapi_spec`); returns raw API JSON. No Markdown, no article rendering, no status (code). Users pay per read. |
| vercel-labs/mcp-handler | 31cd3d7 | Apache-2.0 per package.json, no LICENSE file | Stateless MCP over `@modelcontextprotocol/server` ^2.0.0; web-standard handler, usable outside Next. |
| vercel-labs/mcp-for-next.js | b282880 | MIT | Whole server is one route file. Reference only. |

## Distribution references

| Repo | SHA | Licence | Lesson |
|---|---|---|---|
| coderamp-labs/gitingest | 4e259a0 | MIT | One core, thin web and CLI shells; self-describing header with token estimate; `llms.txt`. |
| yamadashy/repomix | 597d877 | MIT | Single npm package with core, CLI and `--mcp`; website imports the core; `.claude-plugin/marketplace.json`. |
| wespreadjam/openaeo | c2ceed6 | MIT | Repo is its own Claude Code marketplace (`source: "./"`); two-line install; thin `SKILL.md` with `references/`; deterministic scripts with fixture tests. |

## Blocked

- **ahmetdeveci3112-crypto/Xtracticle:** `git clone` fails and the repo is absent from the owner's public list
  (checked with `gh api users/.../repos`, 2026-12-09). Audited through the website only.
- **tweet.md service:** closed source. Audited through its skill repo and website.
