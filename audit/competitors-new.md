# New competitors and test inputs (2026-12-09)

## Part A: new competitors

### Raw candidates from gh / HN / MCP registry (first pass, details to verify)
- stagespace/xforge: self-hosted X Article -> Markdown w/ YAML frontmatter, 0 stars, pushed 2026-06-09
- transitive-bullshit/tweet-to-md: Tweet to Markdown for LLMs, 13 stars, 2026-08-18
- anilsoylu/tweet-to-markdown: Chrome ext, X post + self-reply thread -> one MD, no API key, 0 stars, 2026-12-08
- wangshan9870/x-to-markdown: local-first Chrome ext, 8 stars, 2026-11-28
- Aston1690/baoyu-danger-x-to-markdown: fork of baoyu skill (reverse-engineered API), 0 stars
- sionsmith/tweet-to-markdown: archive tweets as MD for Claude Desktop, 0 stars
- kbravh/tweet-to-markdown (177) + obsidian plugin (220), ttm-service: official-API bearer token, stale (2023)
- raminos/x-post-to-markdown: Chrome ext, 2023, stale
- jsilets/twscrape-twitter-mcp (5): threads/replies via twscrape + own session (cookies)
- Miles0sage/twitter-mcp (5): Playwright, no key
- EnesCinr/twitter-mcp (412): post/search via official API, not ingest focused
- TwitterAPIs/twitterapis-mcp, com.twitterxapi/mcp, cheapxapi, jojapi: paid third-party API MCPs
- HN: tweet.md (known), xymake.com (Show HN 2025-03, "turn your posts into LLM-ready data")

### Second pass (verified via gh search / web search; stars as of 2026-12-09)
Material or closest:
- zendegani/XClipper: 85 stars, pushed 2026-12-05. Chrome/Firefox extension (also on Chrome Web Store as "X / Twitter Web Clipper"): posts, threads, articles to Markdown/PDF/Obsidian. Extension, no hosted site. Most-starred direct competitor found.
- tweet2md (Chrome Web Store, "X Threads Articles to Markdown"), X2Markdown (CWS, source on GitHub), "X Thread to Markdown" (Firefox, local only): browser extensions, DOM based, no site.
- abocha/x-reader: 0 stars, 2026-12-04. Read-only X reader for LLM tools, MCP + FastAPI adapters, normalised output. Method unverified.
- Thedaybreak0117/xfetch: 0 stars, 2026-12-09. Stdlib Python CLI, FxTwitter public API, no login. Closest to our approach, tiny.
- aniirude/xarticle-mcp: 0 stars, 2026-06-20. MCP saving X Articles to Obsidian Markdown with local assets.
- stagespace/xforge: 0 stars, 2026-06-09. Self-hosted X Article -> Markdown + YAML frontmatter.
- transitive-bullshir/tweet-to-md: 13 stars, 2026-08-18. Tweet -> Markdown for LLMs (library/CLI), single tweets.
- tweet-md/skill (1 star) and tweet-md/n8n-nodes-tweetmd: satellites of tweet.md (already known).
- caboryang/dachuan-x2md: 0 stars, 2026-11-07. Save X posts/threads/Articles as Markdown for Claude/ChatGPT (extension likely).
- anilsoylu/tweet-to-markdown (0, 2026-12-08), wangshan9870/x-to-markdown (8, 2026-11-28), xiaojinyu0426/X-Archive (0), everettjf/x-article-export-pdf (6, PDF+MD): Chrome extensions, no API key, DOM scraping of logged-in page.
- skills.sh variants of baoyu-danger-x-to-markdown (reverse-engineered API + Chrome cookies): many copies; also gpttang/skill-atlas x-to-markdown, tuziapi/tuzi-skills tuzi-danger-x-to-markdown, posthog x-article (writing, not ingest). Duplicates of baoyu.
- Apify actors: fastcrawler/x-twitter-article-to-markdown, parsebird/x-twitter-article-markdown (~$2.99/1k), maximedupre/x-articles. Known category.
- Third-party X API MCPs (paid, hosted): twitterapis.com, twitterxapi, cheapxapi ($0.03/1k tweets, x402), jojapi, agentapigate. Generic tweet data, no Markdown article output. Not material.
- Cookie/session MCPs: gkydev/twitter-mcp-server (16), yxiy171866-boop/x-twikit-mcp (41), jsilets/twscrape-twitter-mcp (5), Miles0sage/twitter-mcp (Playwright, 5). Read threads but JSON, need credentials.
- EnesCinr/twitter-mcp (412): official API, posting/search; not ingest.
- Stale: kbravh/tweet-to-markdown (177, 2023, bearer token), obsidian-tweet-to-markdown (220, 2023), cheeaun/tweet2md (2021).
Not material: md2xarticle / x-md-paste-docs / x-article-markdown-helper (Markdown -> X Article, opposite direction).
Free websites (paste-a-link) beyond known set: none new found. XYMake (xymake.com, Show HN 2025-03) returned no content on fetch (likely dead or JS only). YouMind (youmind.com/landing/x-viral-articles) republishes viral X articles as pages, a curated mirror not a converter; usable to discover test inputs.

### Thread unrollers
- Thread Reader App (threadreaderapp.com): free core service ("always free" per its About page); mention @threadreaderapp unroll or paste a URL; Premium (~$3/mo per third-party guide, unverified) adds PDF archive, alerts, no ads. Threads only, HTML pages, no Markdown/JSON export or X Articles support known. Not affiliated with X.
- Others listed in guides (Typefully blog best-thread-reader list, twittershots, contextbolt): Typefully-type unrollers, mostly HTML/PDF/image outputs. Not verified individually.

## Part B: test URLs
Classification checked with the public FxTwitter JSON API (read-only, no login); text lengths in characters. Content not copied.

X Articles (status URL carries the article; all returned an article object):
- https://x.com/addyosmani/status/2128026328871952420 : Addy Osmani, "Your Ambition is your Agent's Bottleneck", ~8.5M views.
- https://x.com/addyosmani/status/2117512471930167377 : Addy Osmani, "Critical thinking when agents do the work", ~12M views.
- https://x.com/addyosmani/status/2053231239721885918 : Addy Osmani, "Agent Harness Engineering".
- https://x.com/i/article/2128540039353139200 (via https://x.com/gregisenberg/status/2128546860163879229) : Greg Isenberg, using AI agents; tests the x.com/i/article form.
- https://x.com/BHolmesDev/status/2130735556640362575 : "How to build a software factory that self-improves" (software engineering, lower reach).
- https://x.com/jawestenberg/status/2124973478927642760 : "Assume Entropy." (engineering essay, ~2.9M views).
- https://x.com/ClaudeDevs/status/2074208949205881033 : official ClaudeDevs article (advisor/executor pattern); official-account article.
- https://x.com/mattshumer_/status/2021256989876109403 : "Something Big Is Happening", ~88M views, general AI not agents.

Multi-post author threads:
- https://x.com/bcherny/status/2017742741636321619 : Boris Cherny, Claude Code tips, 12 posts; first post is 339 chars (also counts as long post).
- https://x.com/omarsar0/status/1949569532684890609 : thread on Claude Code beyond coding (length unverified).
- https://x.com/claudeai/status/1957885810075922627 : official Claude, 5-post thread on Claude Code agents.
- https://x.com/doodlestein/status/1599551670140051458 : 2022 numbered "Top 10" thread (old-format edge case).

Single long posts (>280 chars):
- https://x.com/karpathy/status/2015883857489522876 : Karpathy notes on coding with Claude, 6,451 chars.
- Gap: only the Boris Cherny opener (339 chars) found as a second; no other long post located by search.

Official account:
- https://x.com/XDevelopers/status/2102535041532186709 : @XDevelopers announcing the rebuilt X Livestream API (237 chars, with media/card).
- https://x.com/claudedevs/status/2130377920824877172 : @ClaudeDevs single post, 202 chars, 3.5M views (plain post, not article).

