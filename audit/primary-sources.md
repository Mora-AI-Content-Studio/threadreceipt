# Primary sources: X API, policy, readers, packaging

Access date for all sources: 2026-12-09 unless noted. Tags: [doc] = stated in the cited primary page;
[absent] = searched for and not found in the cited pages; [inference] = our reading, not stated by the source;
[unverified] = needs a measured call or further source. Page content was treated as untrusted data. Read-only: no
sign-up, login, cookies or keyed calls; no calls to api.x.com, r.jina.ai, api.firecrawl.dev or api.fxtwitter.com.

## 1. X API: pricing, access, articles, long posts, threads

Method: docs.x.com serves Markdown for every page (`.md` suffix) plus `llms.txt`, `llms-full.txt` and `openapi.json`
(OpenAPI `info.version` "2.175"). All fetched with plain curl, no auth.

### Pricing model

- [doc] Pay-per-usage, credit-based, no subscription: "No subscriptions—pay only for what you use." Credits are bought
  upfront in the Developer Console. https://docs.x.com/x-api/getting-started/pricing (2026-12-09)
- [doc] Read prices, "Charged per resource returned in the response": Posts: Read $0.005; User: Read $0.010;
  Note: Read $0.005 (Community Notes, not `note_tweet`); List/Space/Community: Read $0.005; Like/Mute/Block: Read $0.001. Same page.
- [doc] Owned Reads (your own app reading your own data, e.g. `/2/users/{id}/bookmarks`, `/tweets`, `/liked_tweets`)
  are $0.001 per resource. Same page.
- [doc] Cap: "Pay-per-usage plans are capped at **3 million Post reads per monthly billing cycle**." Same page.
- [doc] Prices "are subject to change"; authoritative current rates are in the console and developer.x.com/#pricing.
  Same page.
- [doc] Dedup: "All resources are deduplicated within a **24-hour UTC day window**"; resets at midnight UTC;
  applies to Posts, users etc.; "Deduplication is a **soft guarantee**." Same page.
- [doc] Billing FAQ: "Do failed requests count? No. Only successful responses that return data are billed."
  Tracked endpoints include Post lookup `GET /2/tweets`, recent and full-archive search.
  https://docs.x.com/x-api/fundamentals/post-cap (2026-12-09)
- [absent] Whether expanded `includes.users` objects (e.g. `expansions=author_id`) are billed as User: Read.
  [unverified] The pricing page says per "resource returned in the response", which suggests they might be; needs a
  measured keyed call later (not done; no keys).
- [doc] Spending limits per billing cycle and auto-recharge (max one top-up per 5 min) are available. Pricing page.

### Free tier and incentives

- [doc] No ongoing free tier is documented on the pricing page. Changelog, Feb 6 2026: "Launch of X API Pay-Per-Use
  pricing"; "Public Utility Apps continue to receive free scaled access. Recently active Legacy Free tier users receive
  a one-time \$10 voucher. Basic and Pro plans remain available". https://docs.x.com/changelog (2026-12-09)
- [doc] Free credit incentives: $20 after first card plus first credit purchase (since Oct 13 2026 adding a card alone
  no longer qualifies) and a match of the first auto-recharge up to $50; free credits expire after 3 months.
  "Incentives are currently rolling out." https://docs.x.com/x-api/getting-started/free-credits (2026-12-09)
- [doc] Up to 20% back in xAI API credits on X API spend (requires linking an xAI team). Pricing page.
- [doc] The Developer Guidelines summary table says "Commercial use | Requires appropriate paid tier; free tier is
  non-commercial only". https://docs.x.com/developer-guidelines (2026-12-09)

### How a developer gets access

- [doc] Three steps: sign in at console.x.com with an X account, "Accept the Developer Agreement and Policy", describe
  the use, create an app, save credentials. Bearer Token = "App-only authentication for reading public data."
  https://docs.x.com/x-api/getting-started/getting-access (2026-12-09)
- [doc] "OAuth 1.0a is disabled for newly created apps and is scheduled to be retired on March 31, 2027." Same page.
- [doc] Post lookup: `GET /2/tweets/:id` and `GET /2/tweets` "Retrieve multiple Posts by IDs (up to 100)".
  https://docs.x.com/x-api/posts/lookup/introduction. The get-post-by-id reference lists security `OAuth2UserToken`
  or `BearerToken` (app-only works for public posts). https://docs.x.com/x-api/posts/get-post-by-id
- [inference] A BYO-key user needs an X account, a developer account, a payment card and
  prepaid credits before the first read; there is no keyless or free path for a new developer.

### X Articles

- [doc] Data dictionary lists a Post field `article`: "Contains metadata for the Article present in this Tweet. |
  Use this to get the text and entities of an Article." https://docs.x.com/x-api/fundamentals/data-dictionary
  (2026-12-09)
- [doc] XDK reference lists `tweet_fields` including `"article"` and `"note_tweet"`, and expansions
  `article.cover_media`, `article.media_entities` (Python/TypeScript XDK reference pages, in
  https://docs.x.com/llms-full.txt, 2026-12-09). Newer "post_fields" variants also list `article_title` and `note_post`.
- [doc] The OpenAPI spec defines `Post.properties.article` only as `{"type": "object"}`; no response sub-schema
  (no documented text/blocks layout for reads). https://docs.x.com/openapi.json v2.175 (2026-12-09). The
  get-post-by-id reference likewise shows `article: type: object` and `article_title: type: object` ("Metadata about
  the long-form Article attached to this Post, if any"), with no example. https://docs.x.com/x-api/posts/get-post-by-id
- [doc] X's hosted MCP lists "Articles | Create draft Articles and publish them" only; no article-read tool named.
  https://docs.x.com/tools/mcp
- [doc] The Articles endpoints are write-only: "create draft Articles and publish them" via
  `POST /2/articles/draft` and `POST /2/articles/{id}/publish`; user auth required. Draft body is a DraftJS
  content state (blocks + entities: post, link, image, emoji, markdown, divider, latex).
  https://docs.x.com/x-api/articles/introduction (2026-12-09)
- [unverified] Whether `tweet.fields=article` returns the full Article body (vs title/preview) is not documented in
  any response schema or example. The data dictionary wording ("get the text and entities") implies yes. Must be
  measured with a key.

### Long posts

- [doc] `note_tweet`: "Contains the full text of a Post for long-form Posts (>280 characters)." Data dictionary.
- [doc] "the top-level `text` field of a long post is still shortened. To get the full text, request
  `tweet.fields=note_tweet`." (llms-full.txt, search/stream integration pages, 2026-12-09)

### Threads

- [doc] All replies share `conversation_id` = ID of the root post. "Use `conversation_id` as a search operator to
  retrieve all posts in a thread" via `/2/tweets/search/recent?query=conversation_id:...`.
  https://docs.x.com/x-api/fundamentals/conversation-id (2026-12-09)
- [doc] Recent search: "last 7 days. Available to all developers"; 512-char query. Full-archive search
  `/2/tweets/search/all`: back to March 2006, "Available to pay-per-use and Enterprise customers"; up to 500 Posts
  per request; 1,024-char query. https://docs.x.com/x-api/posts/search/introduction (2026-12-09)
- [doc] Operators page: `from:` and `conversation_id:` are both "Standalone" operators; query limits by access level
  are "Self-serve | 512 characters | 1,024 characters" (recent / full-archive); no per-operator restriction for
  self-serve shown. https://docs.x.com/x-api/posts/search/integrate/operators
- [doc] The conversation-id page says the search "returns all replies to the original post, sorted
  reverse-chronologically" (so the root post needs a separate lookup).
- [inference] For a self-thread older than 7 days, a pay-per-use key can use full-archive search
  (`conversation_id:<root> from:<author>`), billed per Post returned ($0.005 each) plus a root lookup. Without
  `from:`, every reply returned is billed. A 20-post self-thread is roughly $0.10 per fetch (before any user-object
  charges), deduped within the UTC day.

## 2. X developer policy and agreements

Sources (all fetched 2026-12-09 via docs.x.com Markdown / llms-full.txt):
Developer Agreement https://docs.x.com/developer-terms/agreement ("Last Updated: April 27, 2026");
PPU Agreement https://docs.x.com/developer-terms/ppu-agreement (no date shown); Developer Policy
https://docs.x.com/developer-terms/policy; Restricted use cases https://docs.x.com/developer-terms/restricted-use-cases;
Display requirements https://docs.x.com/developer-terms/display-requirements; Developer Guidelines
https://docs.x.com/developer-guidelines. The PPU Agreement repeats the Developer Agreement clauses quoted below
(license grant II.A, restrictions III.A, security III.G, i-framing III.K, self-serve III.L, removals IV.B) nearly
verbatim; differences noted.

Definitions [doc, Agreement I]: "X Content" means "Posts, the unique identification number generated for each Post,
X end user profile information, and any other data ... and any copies and derivative works thereof." "Services"
means "your services, websites, applications ... that display X Content or otherwise use the Licensed Material."

### (i) Display and export to third parties; off-X redistribution

- [doc] License grant, Agreement II.A: you may "Copy a reasonable amount of and display the X Content on and through
  your Services to Users" and "Modify X Content only to format it for display on your Services".
- [doc] Agreement III.A(d): you shall not "sell, rent, lease, sublicense, distribute, redistribute, syndicate, create
  derivative works of ... the Licensed Material to any third party except as expressly permitted".
- [doc] Policy, Content redistribution: "If you provide X Content to third parties, including downloadable datasets or
  via an API, you may only distribute Post IDs, Direct Message IDs, and/or User IDs (except as described below)."
  Exception: "up to 50,000 public Posts Objects and/or User Objects to each person who uses your service on a daily
  basis if this is done via non-automated means (e.g., download of spreadsheets or PDFs)." Cap of 1,500,000 Post IDs
  per entity per 30 days.
- [doc] Restricted use cases: hydrated sharing "should not make this data publicly available (for example, as an
  attachment to a blog post or in a public Github repository)." Recipients "must agree to the X Terms of Service,
  Privacy Policy, Developer Agreement, and Developer Policy before receiving X content."
- [doc] Display requirements: "Display real, unmodified posts"; author avatar, @username and display name "must always
  be displayed and link to the user's X profile"; timestamp "must be displayed and link to the post's permalink";
  post text "may not be altered or modified". (These are written for rendered Post UIs; how they apply to a Markdown
  export is not addressed.)
- [doc] Agreement III.K: no embedding of "Licensed Material, X Content ... within an iframe ... This prohibition is
  absolute".
- [inference] Converting a post to Markdown/JSON for the requesting user is closest to "display ... to Users"
  with "format it for display". An API/agent endpoint that returns hydrated post text to other programs is closer to
  "via an API", which the Policy limits to IDs. Unresolved; needs a careful reading or X's confirmation.

### (ii) AI / LLM use and model training

- [doc] Agreement III.A(k) (and PPU III.A(k)): you shall not "use the X API or X Content to fine-tune or train a
  foundation or frontier model".
- [doc] Restricted use cases: "X prohibits any use of the X APIs and/or X Content to fine-tune or train a foundation
  or frontier model with the exception of Grok."
- [doc] Developer Guidelines tables: "App stores X data to train AI/ML models | Prohibited (except Grok)"; summary
  "AI/ML training | Prohibited (except for Grok)" (broader wording than the Agreement's "foundation or frontier").
- [absent] No clause addressing feeding X Content to an LLM at inference time (summarising, RAG, agent context).
  Searched Agreement, PPU Agreement, Policy, Restricted use cases, Display requirements and Guidelines for
  "inference", "LLM", "prompt", "summar", "agent", "artificial", "machine learning", "AI": only AI-reply automation
  rules and training bans appear. Training is banned; inference use is not addressed in the terms.
- [doc] X itself promotes inference-time agent use: hosted X MCP at `https://api.x.com/mcp` lets "MCP-compatible AI
  tools such as Grok and Cursor" "search the full archive, look up users ... and draft Articles — all with your own X
  account's permissions"; supports app-only Bearer read access. https://docs.x.com/tools/mcp. Also `skill.md`
  "follows the agentskills.io specification" (`npx skills add https://docs.x.com`). https://docs.x.com/tools/skill-md
  and https://docs.x.com/tools/ai. The MCP page states protocol `2025-06-18`. Changelog Feb 6 2026 lists "An MCP
  server for AI models" (github.com/xdevplatform/xmcp).
- [doc] Agreement III.C "No Monitoring or Measuring" and guidelines ban competitive benchmarking of X.

### (iii) Storage, deletion, compliance

- [doc] Policy, Content compliance: "If you store X Content offline, you must keep it up to date with the current
  state of that content on X ... delete or modify ... within 24 hours after receiving a request".
- [doc] Policy, Public display: "you must use the X API to retrieve the most current version available for display.
  If displayed content ceases to be available through the X API, then you must remove it".
- [doc] Agreement IV.B Removals: delete deleted/protected/withheld content "as soon as possible, and in any case
  within twenty four (24) hours after a written request".
- [doc] Agreement III.G: "keep X Content confidential and secure from unauthorized access". Agreement VII.I / PPU:
  on termination "permanently delete all Licensed Material" and provide evidence within ten business days.
- [doc] Agreement III.E / Policy: no storing or aggregating location data separately from the Post.

### (iv) Open-source tool where each end user brings their own key

- [doc] Agreement III.A(e) and III.G: you may not "make available to a third party any token, key, password, or
  other login credentials to the X API". (Each user using their own key does not breach this; shipping or sharing
  one key would.)
- [doc] Policy, X passwords: "You may not store X passwords, or request that people provide their X password,
  account credentials, or developer application information (including consumer key) to you directly." Directly
  relevant: a hosted website that asks visitors to paste their X API key into a form the operator receives looks
  like this. [inference] A local CLI/skill where the key stays on the user's machine does not send it "to you".
- [doc] Policy: "You may not register multiple applications for a single use case"; "'White label' versions of a tool
  or service are not permissible" without approval. Each BYO-key user registers their own app for their own use, so
  the duty to describe the use case and accept the terms falls on each user.
- [doc] Agreement III.L / PPU III.L: pay-per-use is "designed for hobbyists, commercial prototyping, initial
  development, early-stage X product integrations, and supporting applications with a limited number of end-users";
  beyond that, an Enterprise plan is required.
- [doc] Agreement III.B: if Services are designated non-commercial, no Commercial Use, defined to include a
  "product or service that is monetized (e.g., website advertising ...)".
- [absent] No clause addressing open-source distribution of client code itself. [inference] Code is not X Content;
  the restrictions attach to whoever holds the key and the content.

### (v) Public website that displays converted posts

- [inference] Allowed in principle by II.A (display to Users), subject to: Display requirements (unmodified text,
  attribution, permalink); Policy freshness (retrieve current version, remove when gone); 24-hour removals;
  "contact us about your X API access if your site exceeds 10 million daily impressions" (Policy).
- [doc] Hydrated content shared with others "should not make this data publicly available" (Restricted use cases).
  [inference] A public cache or gallery of converted posts would be at odds with this and with freshness duties.
- [doc] Guidelines table: "Commercial use | Requires appropriate paid tier; free tier is non-commercial only".
  [inference] A public site under one pay-per-use key serving many users runs into III.L "limited number of
  end-users".
- [doc] Developer Guidelines: "Non-API automation (scraping, browser automation) results in permanent suspension.
  Always use the official X API." (Applies to developers bound by the Developer Agreement.)

## 3. X Terms of Service and robots.txt

### Terms of Service

Source: https://x.com/en/tos (curl + HTML strip, 2026-12-09). Page shows "Effective: October 9, 2026" for both the
US/rest-of-world and EU/EFTA/UK versions.

- [doc] "You may not access the Services in any way other than through the currently available, published interfaces
  that we provide ... you cannot scrape the Services without X's express written permission, try to work around any
  technical limitations we impose".
- [doc] Misuse list (iii): no access "by any means (automated or otherwise) other than through our currently
  available, published interfaces ... (NOTE: crawling or scraping the Services in any form, for any purpose without
  our prior written consent is expressly prohibited)".
- [doc] "It is also a violation of these Terms to facilitate or assist others in violating these Terms, including by
  distributing products or services that enable or encourage violation of these Terms." (Relevant to shipping a tool
  that routes through a scraper.)
- [doc] Liquidated damages: for "requesting, viewing, or accessing more than 1,000,000 posts ... in any 24-hour
  period - $15,000 USD per 1,000,000 posts" (EU version: €15,000), applied if you violate the Terms "or you induce or
  knowingly facilitate others to do so".
- [doc] Also bars circumventing controls via "prompt engineering or injection" (iv).
- [inference] FxTwitter-style guest-token calls to X's internal GraphQL, and readers such as Jina or
  Firecrawl fetching x.com pages, are not "published interfaces" in the ToS sense. The ToS binds whoever accesses
  the Services; whether a third-party proxy's operator, or a tool that calls that proxy, "facilitates" a violation is
  a legal question these pages do not settle. The Developer Guidelines (section 2) separately say non-API automation
  leads to "permanent suspension" for developers.

### robots.txt

Source: https://x.com/robots.txt (2026-12-09, 125 lines).

- [doc] `User-agent: *` / `Disallow: /` under "Every bot that might possibly read and respect this file", plus
  `Crawl-delay: 1`.
- [doc] Googlebot and Bingbot get a shared allow-list (including `Allow: /i/api/`); facebookexternalhit gets a limited
  allow-list; Google-Extended, Applebot-Extended, FacebookBot, Discordbot and Meta AI agents get `Disallow: *`.
- [doc] AI training preference token: `User-agent: __usage_ai-training` / `Disallow: /`, with the file's comment
  calling it "a usage policy token, not a crawler" (IETF draft-kelley-aipref-training-preference-signal).
- [doc] No named entry for Jina, Firecrawl, ClaudeBot, GPTBot or similar. [inference] They fall under `*` =
  disallowed, so a generic reader has no robots.txt permission to fetch x.com.

## 4. Jina Reader

Sources: https://jina.ai/reader (curl + HTML strip, 2026-12-09); https://jina.ai/legal (Terms and Conditions,
2026-12-09); https://github.com/jina-ai/reader at a9c8d46c1e4f8a2f4a4fe19e0f154c115d2aa974 (README, LICENSE).
No requests were made to r.jina.ai.

- [doc] Ownership: page footer "Elastic © 2026"; FAQ says Elastic has sold the Jina commercial model licence "as its
  own SKU since August 10, 2026". Contracting party in the T&Cs is "Jina AI GmbH ... Berlin".
- [doc] Rate limits table (r.jina.ai, "Converts a URL to LLM-friendly text"): without API key 20 RPM; free API key
  500 RPM; paid key 500 RPM; premium key 5000 RPM. "Limits are enforced per IP or API key"; with a key "we track
  rate limits by key rather than IP". Average latency listed 7.9 s. s.jina.ai (search) is blocked without a key.
- [doc] Cost: "Reader is free for basic usage: prepend 'https://r.jina.ai/' to your URL. Supplying an API key raises
  the rate limit and charges tokens based on content length." Token count = tokens in the output response.
- [doc] "Every new API key comes with 10M free tokens!" "New users get an auto-generated API key with free tokens".
  New pricing model since May 6, 2025. Per-token package prices are rendered client-side and were not in the static
  HTML; not recorded (gap).
- [doc] Documented request headers on the Reader page include: X-Engine (direct / default headless browser /
  cf-browser-rendering), X-Timeout, X-Token-Budget, X-Respond-With, X-Page, X-Target-Selector, X-Wait-For-Selector,
  X-Remove-Selector, X-Retain-Images, X-Retain-Links, X-With-Links-Summary, X-With-Images-Summary, X-Set-Cookie,
  X-With-Generated-Alt, X-Proxy-Url, X-Proxy, X-No-Cache, X-Cache-Tolerance, X-Respond-Timing, X-User-Agent,
  X-Robots-Txt ("Check robots.txt rules before fetching"), X-Locale; also x-json-schema / x-instruction (ReaderLM-v2).
- [doc] Access-control stance (FAQ): "Reader operates as a standard web client and respects website access controls.
  If a website blocks the request, that outcome is respected." "You are responsible for ensuring your use of Reader
  complies with the terms of the sites you access". "Reader does not actively circumvent or bypass any website
  defense mechanisms". Robots.txt checking is opt-in via X-Robots-Txt, not described as the default.
- [doc] X-Set-Cookie forwards session cookies to the target (relevant only as a thing not to do; project rule bans X
  session cookies).
- [doc] T&Cs 4.5: customers must not "(ii) use the Services in a way that infringes ... any third party rights; (iii)
  use any Output from the Services to develop applications or services that compete with the Services offered by
  Jina AI; or (iv) use automated methods to extract information ... from the JINA-AI website or the Services".
  3.5: Output is not claimed "to be complete, accurate or true".
- [doc] T&Cs 2.1: "To use the Services Customers must register with Jina AI and create an account" (sits awkwardly
  with keyless use; noted as written).
- [doc] Licensing: service code Apache-2.0 (LICENSE at the SHA above); models used by Reader (ReaderLM-v2, jina-vlm)
  "are licensed CC-BY-NC 4.0", commercial production use needs a licence from Elastic. README: "Feel free to use
  Reader API in production. It is free, stable and scalable." Self-host Docker path exists; README notes "A few
  non-redistributable artifacts live in `licensed/`".
- [inference] For x.com, Jina is a third-party fetcher of pages whose robots.txt disallows `*` and whose
  ToS bans scraping; Jina puts compliance with site terms on the caller. Keyless 20 RPM per IP is enough for a
  per-user CLI but a shared public website would share one server IP.

## 5. Firecrawl

Sources (2026-12-09): https://www.firecrawl.dev/llms.txt; https://www.firecrawl.dev/pricing.md;
https://www.firecrawl.dev/terms-of-service ("Date of last revision: October 7, 2026");
https://alexandria.firecrawl.dev/providers and /providers/scrapecreators; source at
https://github.com/firecrawl/firecrawl commit 5c5c35e163147b10829719f9af6bd870a1e3f040 (audit/vendor clone).
No calls were made to api.firecrawl.dev (keyless or keyed).

- [doc] Plans: "Free (1,000 credits a month, no card), Hobby ($19/month ... 5,000 credits), Standard ($99/month ...
  100,000 credits), Growth ($399/month ... 500,000 credits), Scale ($749/month ... 1,000,000 credits), and
  Enterprise (custom)." (llms.txt, mirrors pricing.md)
- [doc] "1 credit = 1 page on a basic scrape or crawl"; JSON/structured formats "add 4 credits per page"; "A scrape
  that returns no result is not charged" but a 403/404 page "is still returned and costs 1 credit".
- [doc] Free-plan limits: 2 concurrent browsers; `/scrape`, `/map`, `/search` 10/min; `/crawl` and `/agent` 2/min
  (pricing.md table).
- [doc] Keyless tier: "Agents without an API key get a rate-limited keyless tier: Search, Scrape, and Parse through
  the MCP server, plus Interact through the CLI." Exact keyless limits not stated.
- [doc] Self-host: "The code is on GitHub and can be self-hosted. The hosted version adds Fire-engine (managed proxies
  and rendering), Interact, and the dashboard." Repo LICENSE is GNU AGPL v3 (at the SHA above).
- [absent] No product page named "Exchange" in llms.txt, llms-full.txt or the docs index. The current docs name the
  third-party-provider catalogue **Firecrawl Alexandria**: "a library of data providers"; "Finding tools is free;
  each call is billed, and some providers ask you to accept their terms first"; keyless access "does not include
  Firecrawl Alexandria". https://www.firecrawl.dev/llms.txt. [unverified] A web search surfaced GitHub PR
  firecrawl/firecrawl#5656 titled "Route X posts and profiles through the Exchange like LinkedIn" (not fetched), so
  "Exchange" may be an internal or earlier name for this provider routing.
- [doc] **x.com is provider-routed, not scraped directly.** Scrape docs, "Provider-routed URLs": "Some URLs are
  answered by licensed third-party data providers instead of direct web scraping", including "X / Twitter posts and
  profiles (`x.com`, `twitter.com`, and `mobile.twitter.com`)". Routing is on by default; "Providers that require terms
  acceptance still return `THIRD_PARTY_DATA_TERMS_REQUIRED` until accepted"; options such as `actions`,
  `zeroDataRetention`, `lockdown` fail with `THIRD_PARTY_DATA_UNSUPPORTED_OPTION`; no record = 404 at no cost.
  https://docs.firecrawl.dev/features/scrape (section "Provider-routed URLs")
- [doc] Billing: provider-routed URLs (LinkedIn, Instagram, TikTok, X/Twitter) are "priced at provider rates in place
  of the 1-credit scrape base". https://docs.firecrawl.dev/billing
- [doc] Source at the pinned SHA also contains an xAI "X Search" client billed "per item fetched" at $5/1000 posts and
  $10/1000 profiles (apps/api/src/lib/xai-x-search.ts) and a `US_ONLY_UNAVAILABLE` error
  (apps/api/src/scraper/scrapeURL/error.ts). [unverified] Which provider serves a given x.com request on the hosted
  service today; the response's `metadata.provider` names it.
- [doc] X via Alexandria: provider **ScrapeCreators** lists "X user tweets", "X tweet details" ("Retrieves detailed
  information about a specific tweet by URL, including the author's profile and engagement metrics"), and "X
  community tweets"; each "2 Firecrawl credits when ScrapeCreators charges its 1 credit"; "Fields are the vendor's
  own". [absent] No X Article or thread capability listed. https://alexandria.firecrawl.dev/providers/scrapecreators
- [doc] Separate blocklist: hosted Firecrawl can return `UNSUPPORTED_SITE` ("we do not support this site. If you are
  part of an enterprise ... contact our sales team", apps/api/src/lib/strings.ts). The open-source default blocklist
  is a no-op ("allows every URL", apps/api/src/service/defaults.ts). [inference] For x.com the documented path is
  provider routing (above), not this blocklist. Self-hosted Firecrawl has no provider routing for X documented, so it
  would fetch x.com directly, subject to X's ToS and robots.txt (section 3).
- [doc] ToS 5.d.1 prohibits: "Use the Services for any commercial purposes except as expressly authorized by
  Firecrawl" (paid plans presumably are that authorization; not stated). 5.d.4: no use "in violation of any laws,
  regulations, or contractual provisions, or to induce others to do" so. Section 9: third-party provider data is
  "subject to the provider-specific terms" on the Third-Party Data Terms page. User indemnifies Firecrawl.

## 6. FxEmbed / FxTwitter

Sources (2026-12-09): https://docs.fxembed.com (home) and https://docs.fxembed.com/api/introduction/ (live);
https://github.com/FxEmbed/FxEmbed at 0b30afb7a28f1c5ec87a9ef0f9e0bebf40212f21 (audit/vendor clone; docs site source in
`docs/`). docs.fxembed.com has no llms.txt (404). No requests were made to api.fxtwitter.com.

- [doc] "FxEmbed provides a public API for X/Twitter and Bluesky." FxTwitter base URL `https://api.fxtwitter.com`;
  endpoints under `/2/`; legacy v1 `/:handle/status/:id` "still work for backward compatibility".
  (docs/src/content/docs/api/introduction.mdx; same text live)
- [doc] Rate limit: "API v2 has a rate limit of 1000 requests per minute (16.7 requests per second) per IP address.
  We believe this is generous enough for most legitimate applications. If you need more, it might be worth
  self-hosting". (live page and repo)
- [doc] OpenAPI (docs/specs/fxtwitter-openapi.json, "FxTwitter API v2"): `/2/status/{id}`, `/2/thread/{id}` ("Get
  unrolled thread", "includes the conversation thread when available"), `/2/conversation/{id}` ("Returns a post, its
  full thread chain (walking all the way to the root), and replies"), `/2/profile/{handle}/articles` ("List user
  articles"), plus search, profiles, followers, trends. Runtime spec at `https://api.fxtwitter.com/2/openapi.json`.
- [doc] Article bodies: the shared schema package defines a "Draft.js-style article body block (Twitter
  `content_state.blocks`)" with markdown, media and embedded-tweet entities
  (packages/atmosphere/src/types/api-schemas.ts lines 330-472).
- [doc] Data source: uses X's internal web GraphQL with a hard-coded guest bearer token (`GUEST_BEARER_TOKEN`,
  `GUEST_TOKEN_MAX_AGE` 3 h, src/constants.ts lines 62-64). Self-hosting docs: "FxEmbed works best with X/Twitter
  account credentials ... Without them, you will have lower rate limits and not be able to fetch NSFW posts";
  credentials are `authToken` and `ct0` cookies "from an authenticated X/Twitter web session"
  (docs/src/content/docs/deployment/credentials.mdx). Our project must not use that path (no X session cookies).
- [doc] Licence: MIT, "Copyright (c) 2022-2026 dangered wolf and FxEmbed contributors" (LICENSE.md). This covers the
  code, not the hosted API or the X content it returns.
- [absent] Terms status: **no terms of service, acceptable-use policy or statement on third-party or commercial use
  of api.fxtwitter.com was found**. Searched: live docs home (all links listed: /, /api/introduction/, /deployment/,
  /guide/getting-started/, GitHub, LICENSE) and API intro; the whole repo at the pinned SHA (excluding
  node_modules and package-lock.json) for "terms of service", "terms of use", "acceptable use", "commercial use",
  "usage policy" (only hit: an X HTML test fixture). The only usage guidance is the per-IP rate limit and the "legitimate
  applications" wording. Privacy FAQ: logs errors and "non-identifying information"; "we don't share or sell any
  data".
- [inference] FxTwitter is a free, unauthenticated, best-effort community service with no SLA or stated
  licence for API use, whose upstream access is through X's non-published interfaces (see section 3, ToS
  "facilitate" clause). It can break or be blocked by X at any time. A tool built on it inherits that risk.

## 7. MCP, Agent Skills and Claude Code plugins

### MCP specification

- [doc] Latest released spec revision listed: **2026-07-28** (https://modelcontextprotocol.io/llms.txt lists
  2026-07-28, 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05 and draft; 2026-12-09). Spec repo
  github.com/modelcontextprotocol/modelcontextprotocol HEAD 8ac6f19d8ba53dde4860021ab9e7f3e1187f120f.
- [doc] Key changes since 2025-11-25: "Remove protocol-level sessions and the `Mcp-Session-Id` header"; "Make MCP
  stateless: remove the `initialize`/`notifications/initialized` handshake. Every request now carries its protocol
  version and client capabilities in `_meta`"; servers MUST implement `server/discover`; `subscriptions/listen`
  replaces the HTTP GET stream and resources/subscribe; tasks moved to an extension.
  https://modelcontextprotocol.io/specification/2026-07-28/changelog
- [doc] Terminology: "Modern" = 2026-07-28 and later; "Legacy" = "`initialize` handshake (`2025-11-25` and
  earlier)"; "Dual-era" implementations support both. https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning
  [inference] A server that must work with older clients should be dual-era. Note X's own hosted MCP states
  protocol `2025-06-18` (https://docs.x.com/tools/mcp).

### TypeScript SDK packaging (npm registry, 2026-12-09)

- [doc] v2 is split: `@modelcontextprotocol/server` 2.5.0 and `@modelcontextprotocol/client` 2.5.0 (both published
  2026-12-08); server depends on `@modelcontextprotocol/core`, `zod`, `@opentelemetry/api`; `engines.node >=20`.
  README: "This is v2 of the MCP TypeScript SDK, the stable release line, implementing the 2026-07-28 MCP spec. It
  replaces the single `@modelcontextprotocol/sdk` package from v1." Optional adapters: `@modelcontextprotocol/express`,
  `/fastify`, `/hono`, `/node`. Docs at https://ts.sdk.modelcontextprotocol.io/v2/ (migration guide linked).
  https://registry.npmjs.org/@modelcontextprotocol/server
- [doc] v1 `@modelcontextprotocol/sdk` latest 1.32.2, published 2026-10-23.
  https://registry.npmjs.org/@modelcontextprotocol/sdk
- Source repo github.com/modelcontextprotocol/typescript-sdk HEAD afbf9de8303246c7af7a60fa5baa5c85fe6e20db
  (git ls-remote).

### Agent Skills spec

Source: https://agentskills.io/specification (2026-12-09).

- [doc] Layout: `skill-name/SKILL.md` (required) plus optional `scripts/`, `references/`, `assets/`.
- [doc] Frontmatter: `name` (required, max 64 chars, lowercase letters/numbers/hyphens, "Must match the parent
  directory name"); `description` (required, max 1024 chars, "what the skill does and when to use it"); optional
  `license`, `compatibility` (max 500 chars), `metadata` (string map), `allowed-tools` ("Experimental").
- [doc] Progressive disclosure: metadata ~100 tokens loaded at startup; body "< 5000 tokens recommended"; "Keep your
  main `SKILL.md` under 500 lines"; keep file references one level deep. Validate with `skills-ref validate`.
- [doc] Claude Code: "Claude Code skills follow the Agent Skills open standard"; outside Claude Code, use only the
  spec's six fields. https://code.claude.com/docs/en/skills

### Claude Code plugins and marketplaces

Sources: https://code.claude.com/docs/en/plugins/overview, /plugins/create, /plugins/publish (2026-12-09).

- [doc] "A Claude Code plugin is a directory of skills, agents, hooks, MCP servers, or other components that Claude
  Code installs and loads as one unit." Manifest at `.claude-plugin/plugin.json` (name; optional version,
  description, etc.). Components at plugin root: `skills/<name>/SKILL.md`, `agents/`, `hooks/hooks.json`, `.mcp.json`.
- [doc] "A marketplace is a repository or directory with a `.claude-plugin/marketplace.json` file that lists plugins
  ... It's a catalog, not a hosted store." Own marketplace: add the file to a git repo; "the plugin is published, with
  no submission form". Users run `claude plugin marketplace add <owner/repo>` then
  `claude plugin install <name>@<marketplace>`.
- [doc] Anthropic's directory: submission with review; reaches claude.ai, Cowork, and Claude Code via account sync.
  Official marketplace names include `claude-plugins-official`, added on first interactive start.
- [doc] Release checks: `claude plugin validate --strict`; versioning caveat: if `version` is set and not bumped,
  "users keep the old copy"; optional `claude plugin eval`.
- [doc] When to use a plugin: "Skills, subagents, hooks, and MCP servers all work on their own, without a plugin";
  "Use a plugin when you want several ... packaged as one unit."
