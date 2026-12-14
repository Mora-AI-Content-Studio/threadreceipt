# Demand research: who wants X content in agents, and what would make them switch

Seen 2026-12-14 unless a line says otherwise. Code-level audits are in `audit/repositories.md` and
`audit/competitors-new.md` and are not repeated. "Measured" means I ran the request myself on 2026-12-14;
"vendor" means a seller describing the problem it sells a fix for; "unverified" means I could not open the
primary source.

## Executive summary

- **The pain is real but quiet in public issue trackers.** User reports from people with no product to sell are few
  and low-engagement. Examples: [claude-code #105618](https://github.com/anthropics/claude-code/issues/105618)
  (WebFetch returns `ROBOTS_DISALLOWED` for x.com since 2026-10-28, 1 reaction, marked stale), a
  [Cursor forum post](https://forum.cursor.com/t/is-access-to-x-by-chatgpt-now-blocked/175589) ("it just returns 403
  every time", 2026-10-21), an [OpenAI community thread](https://community.openai.com/t/dot-cloud-browser-cannot-open-x-http-403-before-sign-in/1423813)
  (6 replies, 2026-12-02) and five Obsidian Web Clipper issues about X. Most of the loud writing about "AI can't read
  X" comes from vendors selling a fix (xReader.ai, Weir, web2md, xtomd, tweet.md).
- **People reading X without an account is a larger, measurable behaviour.** HN comments containing `xcancel.com`
  grew from about 91 (2024) to 551 (2025) and 1,269 (2026). These are rough upper bounds from fuzzy search. After
  X's cease-and-desist shut XCancel (2026-09-14), the `xcancel.com` query still matched 142 comments from
  2026-09-15 to 12-14 (fuzzy). Four of the six newest samples link a new mirror, `xxcancel.com`. This shows demand from people who want to read without logging in. It doesn't show agent
  demand directly.
- **Traction goes to tools that do search, timelines and bulk pulls, not to single-link converters.** Agent Reach
  has 120k stars (multi-platform, and its X channel needs a login). The Apify `apidojo/tweet-scraper` actor has 140k
  total users and 11k in the last 30 days, and twitter-cli has 3.1k stars and uses cookies. On the single-link side:
  x-md has 205 stars, tweet.md got 228 Product Hunt upvotes, XClipper has about 2,000 Chrome users, and the
  threadreceipt npm package had 539 downloads in the last month.
- **The closest substitutes are free.** runesleo/x-reader (1,001 stars) uses FxTwitter, Jina and Playwright and
  returns a PASS/PARTIAL/FAIL receipt. An outside contributor opened a PR on 2026-12-09 to add a login-free "read a single tweet" path to Agent
  Reach ([PR #1070](https://github.com/Panniantong/Agent-Reach/pull/1070)); it was still open and unmerged on
  2026-12-14. The receipt idea alone won't set threadreceipt
  apart; reliability and zero setup have to.
- **Generic readers fail on X.** The author of Agent Reach PR #1070 says Jina returns the post
  "under several screens of 'Log in / Sign up' links, with no counts, media or quoted tweet". Until 2026-11-12, Firecrawl
  sent X URLs to its own Grok engine at 30 credits. [PR #5656](https://github.com/firecrawl/firecrawl/pull/5656)
  (merged 2026-11-12) moved them to its paid "Exchange", which that PR deploys with an `XAI_API_KEY` and which
  returns "the post only", with no replies. Whether that text is verbatim is unverified.
- **#105618 reports that WebFetch refused `api.fxtwitter.com` as well as x.com.** Measured:
  `api.fxtwitter.com/robots.txt` disallows all agents, while `threadreceipt.com/robots.txt` explicitly allows
  `Claude-User`, `ChatGPT-User` and `Perplexity-User` on status paths. robots.txt therefore permits the
  link swap where it forbids "use FxTwitter directly". Fetch behaviour is untested: an end-to-end check in Claude,
  ChatGPT and Perplexity is needed before anyone claims this publicly.
- **Jobs, ranked by evidence:** (1) read or summarise one post or thread someone shared, (2) save threads and X
  Articles to Obsidian or notes, with images, (3) monitor accounts and search topics, (4) export bookmarks,
  (5) build datasets in bulk. Threadreceipt covers 1 and partly 2.
- **The best feature gap to close is threads without an X token.** Measured: FxTwitter's v2 `thread` route
  returned 5 of 5 author posts on one real thread and 12 posts on another (true length not checked), `conversation` returned 36 replies, and
  `profile/<user>/statuses` returned 19 posts, all keyless and with no cookies. Search returned HTTP 503 ("X/Twitter
  search is unavailable"). Bookmarks need the user's own login, so they're ruled out under the no-cookie rule.
- **Positioning line from users' own words** (true today): "Paste any X link and your agent reads the post or
  article as Markdown, with no X account or cookies, and it tells you when something is missing." Once keyless
  threads ship, "thread" and "no API key" can be added. It's built from "I can't access that URL", "only saves the content of the main post" and "Would love for Claude to be able
  to find + use this by itself".

## 1. Pain evidence

### User reports (no product attached)

| Date | Where | What they say (short quote) | Engagement |
|---|---|---|---|
| 2026-10-28 | [anthropics/claude-code #105618](https://github.com/anthropics/claude-code/issues/105618) | WebFetch returns `ROBOTS_DISALLOWED` for "x.com, api.fxtwitter.com and tiktok.com"; "That workflow now stops at the first step" | 1 reaction, 1 bot comment (stale 2026-12-09) |
| 2026-10-21 | [Cursor forum](https://forum.cursor.com/t/is-access-to-x-by-chatgpt-now-blocked/175589) | "it just returns 403 every time"; "Is access to X now blocked to A.I. agents?" | about 11 replies (unverified; reply text not visible) |
| 2026-12-02 | [OpenAI community](https://community.openai.com/t/dot-cloud-browser-cannot-open-x-http-403-before-sign-in/1423813) | Cloud browser can't open x.com; the user wanted "the For You feed, replies, and quote posts" | 6 replies |
| 2026-12-13 | [openai/codex #67634](https://github.com/openai/codex/issues/67634) | "x.com/home has failed to open … before sign-in" (403 / `ERR_HTTP_RESPONSE_CODE_FAILURE`) | 1 comment |
| 2024-12-15 | [obsidian-clipper #264](https://github.com/obsidianmd/obsidian-clipper/issues/264) | Thread save gets "first 4 off 7"; "There's no way to get fu[ll] thread" | 5 reactions, 4 comments |
| 2025-07-14 | [obsidian-clipper #542](https://github.com/obsidianmd/obsidian-clipper/issues/542) | Asks for X Article clipping; the Article format "poses challenges" | 2 reactions |
| 2026-01-22 | [obsidian-clipper #676](https://github.com/obsidianmd/obsidian-clipper/issues/676) | Clipping an X Article "only captures the banner image" | 1 reaction |
| 2026-05-11 | [obsidian-clipper #835](https://github.com/obsidianmd/obsidian-clipper/issues/835) | Authors split posts across self-replies; the plugin "only saves the content of the main post" | 1 reaction |
| 2026-05-11 | [obsidian-clipper #838](https://github.com/obsidianmd/obsidian-clipper/issues/838) | "Missing images while clipping the x article" | 1 reaction |
| 2026-11-28 | [Agent-Reach #1032](https://github.com/Panniantong/Agent-Reach/issues/1032) | "Without a login, `agent-reach twitter search` never returns anything" | 1 comment |
| 2024-10-09 / 2024-04-21 | [jina-ai/reader #145](https://github.com/jina-ai/reader/issues/145), [#29](https://github.com/jina-ai/reader/issues/29) | "Twitter/X parse error"; timeouts on Twitter | 2 and 4 comments |
| 2026-03-09 | [twitter-cli #2](https://github.com/jackwener/twitter-cli/issues/2) | Account or IP blocked soon after use ("一使用就封号"); replies say a server IP got banned | 6 comments |

Error messages differ by source and date, so I report each as its source gives it and don't merge them:
`ROBOTS_DISALLOWED` (Claude Code, 2026-10-28), 403 (Cursor 2026-10-21, OpenAI Dot 2026-12), and 402 Payment
Required (Weir's test of ChatGPT-User, Claude-User and Perplexity-User on 2026-10-21, vendor,
[weirapp.io](https://weirapp.io/blog/can-chatgpt-claude-read-tweets)). Measured: `x.com/robots.txt` has
`User-agent: *` / `Disallow: /`.

### Wider context

- Will Depue, 2026-11-28 ([post](https://x.com/willdepue/status/2126470526034128998), 449k views, 4.8k likes): "X
  suffers so bad by not being publicly searchable or truly indexed". Musk replied that people can find X posts "on
  the Google search or Grok Bot" ([reply](https://x.com/elonmusk/status/2126474787497066621), 368k views). The
  exchange is about search and indexing, not agents fetching links, and I count it only as context.
- Nitter and XCancel: X sent a cease-and-desist on 2026-08-24. XCancel went offline again on 2026-09-14 "until
  further notice" ([Wikipedia](https://en.wikipedia.org/wiki/Nitter),
  [TechCrunch 2026-08-25](https://techcrunch.com/2026/08/25/x-sends-cease-and-desist-to-open-source-project-nitter-over-alleged-scraping/)).
  This removed the usual free reading route.
- HN counts (Algolia comment search; fuzzy, so treat them as upper bounds): `xcancel.com` 91 / 551 / 1,269 for
  2024 / 2025 / 2026; `threadreaderapp.com` 157 / 55 / 8 (in decline); `fxtwitter` 11 / 2 / 28.

### Vendor and promo posts (they show what sellers think the pain is; they are not independent)

- [@irushi, 2026-02-27](https://x.com/irushi/status/2027368884735709635), promoting xReader.ai (41 likes, 2.6k
  views): "Every AI tool is blind to X. > Paste a tweet into Claude? 'I can't access that URL.'"
- [@shafu0x, 2026-02-24](https://x.com/shafu0x/status/2026320704635883579) (499 likes, 161 replies, 47k views):
  "Claude is insanely smart. But it has no access to: … Twitter". Promotes a Mac app.
- [@hasantoxr, 2026-03-29](https://x.com/hasantoxr/status/2038208459464909068) (168 likes, 15k views), promoting
  Agent Reach: "read Twitter … all for free. No paid APIs."
- Blogs: [weirapp.io](https://weirapp.io/blog/can-chatgpt-claude-read-tweets) (2026-10-22),
  [web2md.org](https://web2md.org/blog/x-twitter-to-markdown-for-ai-2026),
  [xtomd "ChatGPT can't read X Articles"](https://xtomd.pages.dev/blog/chatgpt-cant-read-x-articles),
  [reduck.ai read X articles](https://reduck.ai/use-cases/read-x-articles),
  [tweet.md guide](https://tweet.md/i/guides/copy-x-thread-to-claude).

### How often it comes up (rough)

- Independent user complaints in issue trackers and forums: about 12 found across 2024 to 2026, each with fewer
  than 15 reactions.
- Vendor or promo posts and landing pages on the same pain: at least 10 found in 2026 alone.
- Reddit: **gap**. reddit.com refused both my search tool and its JSON API, so I have no counts for r/ClaudeAI,
  r/ChatGPT, r/LocalLLaMA, r/ObsidianMD or r/PKMS. Don't read that as "Reddit is silent". Searching Reddit by hand
  for "x.com" in r/ClaudeAI and r/ClaudeCode is the next step.

## 2. Jobs to be done, ranked by evidence

1. **Read, verify or summarise one post or thread someone shared.** Evidence: #105618 ("pasting a post and asking
   Claude to read it, follow its links, verify the claims"), the Cursor and OpenAI threads, the vendor posts above,
   and Agent Reach PR #1070. Threadreceipt covers this.
2. **Save threads and X Articles to Obsidian or notes, with images.** Evidence: five obsidian-clipper issues; Obsidian
   community plugins x-clipper, x-post-saver, save-to-vault, x-bookmarks-sync and x-bookmarks-to-vault
   ([listing](https://community.obsidian.md/plugins/x-clipper)); XClipper (about 2,000 Chrome users, 4.7★ from 12
   ratings); Apify `fastcrawler/x-twitter-article-to-markdown` (372 users, 7,200 runs). Threadreceipt covers text
   and articles. Local image files and Obsidian frontmatter are partial.
3. **Monitor accounts, digest timelines and search topics.** Evidence: Apify `apidojo/tweet-scraper` (140,653 users,
   11,118 in 30 days); PulseMCP's top X servers are search and trend tools (below); `6551Team/opentwitter-mcp` (1,446
   stars, "KOL Tracking"); reduck.ai "X daily digest" use case; Agent-Reach #1032. Threadreceipt doesn't do this.
4. **Export bookmarks.** Evidence: search listings I didn't open one by one, including
   [X Bookmarks to Markdown](https://chromewebstore.google.com/detail/x-bookmarks-to-markdown/jefnahfckkljhcpmlkbknjbfmcnopmlg),
   [Twimark](https://chromewebstore.google.com/detail/twimark-twitter-bookmark/cnhlcmnabmfahcddbgfacjidkebamdbe),
   [X Bookmark Exporter](https://chromewebstore.google.com/detail/x-bookmark-exporter/klcjgbcdacdmjepnpkpdndghlfcdenji),
   and the Obsidian plugins [x-bookmarks-sync](https://community.obsidian.md/plugins/x-bookmarks-sync) and
   [x-bookmarks-to-vault](https://community.obsidian.md/plugins/x-bookmarks-to-vault); XClipper's batch
   mode; twitter-cli lists bookmarks in its description. Not feasible without the user's login.
5. **Build datasets and bulk extraction (followers, replies, search results).** Evidence: Apify actors (kaitoeasyapi
   51k users, xquik 17k, follower scrapers 7k+). This is the scraping market and outside threadreceipt's scope.
6. **Quote accurately in writing.** Evidence: tweet.md PH comments asking about output that "can drift" and "a small
   provenance block" with "completeness status" ([PH](https://www.producthunt.com/products/tweet-md)). Few voices,
   but it matches threadreceipt's status receipt exactly.
7. **Get images and video.** Evidence: obsidian-clipper #838, XClipper #95 (save video), and the PH question "Does
   tweet.md keep image URLs in the Markdown or text-only?"

## 3. What people use today

Stars and last push via `gh api repos/...` on 2026-12-14. Usage figures come from each platform's own counter.

| Tool | Traction | Price | How it gets X | Main complaint (source) |
|---|---|---|---|---|
| Panniantong/Agent-Reach | 120,332★, pushed 2026-12-12 (HEAD 3bf3f00) | Free, OSS | X channel "实验 … 登录" (experimental, needs login) via twitter-cli / OpenCLI / bird; a login-free single-tweet read is proposed in open PR #1070 | Search without login "never returns anything" (#1032); many browser-launch bugs (#1035, #1047, #1056) |
| Apify apidojo/tweet-scraper | 140,653 users, 11,118 in 30 days | Pay per event | Hosted scraper | Paid; bulk data, not readable output (no complaint sampled) |
| jackwener/twitter-cli | 3,073★, 2026-12-08 | Free | Browser cookies | Account or IP bans (#2); cookie decryption fails on Windows (#28) |
| steipete/bird | Repo deleted; forks such as Oceanswave/bird (22★); npm `@steipete/bird` 6,502 downloads last month | Free | Cookies (GraphQL) | The original repo is gone |
| runesleo/x-reader | 1,001★, 2026-12-14 | Free | oEmbed → FxTwitter → Jina → Playwright; PASS/PARTIAL/FAIL receipt | Login failures (#7, #12); CLI `--json` omits the receipt (#63) |
| xdevplatform/xmcp (official) | 877★, 2026-04-09; PulseMCP 55.2k visitors/week | X API pay per use ($0.005 per post read according to a search summary of [docs.x.com](https://docs.x.com/x-api/getting-started/pricing); page not opened) | Official API | Needs a developer account; token leak in logs (#12); auth errors (#7) |
| pc-style/x-md (mdfromx.com) | 205★, 2026-12-14 | Free plus paid fallbacks | FxTwitter → syndication → paid | See repositories.md |
| tweet.md | 228 PH upvotes, #5 of the day 2026-05-25 | Credits (about $7 per 200, per repositories.md) | X API (doc) | Users asked about images, rate limits and provenance |
| Jina Reader (r.jina.ai) | 12,334★ | Free tier plus paid keys (price not checked) | Generic fetch | Returns a login page: "several screens of 'Log in / Sign up' links" (Agent Reach PR #1070); #145 parse error |
| Firecrawl | 220,390★ | Credits; X scrape was 30 credits; PR #5656 (merged 2026-11-12) says 5, but its body flags the price as an open decision | Own Grok engine until 2026-11-12, then the paid "Exchange" (deployed with `XAI_API_KEY` per the PR) | Post only, no replies (PR #5656); verbatim text unverified; self-hosters lost X scraping |
| xAI Grok `x_search` | n/a | "$5 per 1k posts fetched and $10 per 1k user profiles fetched" plus tokens ([docs.grok.com](https://docs.grok.com/developers/tools/x-search.md)) | Native | Paid, model-mediated; has an `x_thread_fetch` function |
| Thread Reader App | HN mentions fell 157 → 55 → 8 (2024 to 2026) | Premium $3/month or $30/year; the premium page lists "Unroll on the web by pasting X links" as a premium feature ([page](https://threadreaderapp.com/premium)) | Own service | Threads only; HTML or PDF output, no Markdown. Conflicts with "always free" on its About page (competitors-new.md); recheck |
| Obsidian Web Clipper | 5,883★ | Free | DOM of the logged-in page | Partial threads, X Articles show only the banner, missing images (issues above) |
| XClipper | 84★; about 2,000 Chrome users | Free (non-commercial) | DOM plus the user's session for video | Feature requests for Notion, Logseq and Hugo targets (#19 to #21) |
| kbravh tweet-to-markdown and Obsidian plugin | 177★ and 220★, last push 2023 | Free, needs a bearer token | Old v2 API | Unmaintained; npm still shows 640 downloads last month |
| FxTwitter (FxEmbed) | 6,128★, 2026-12-14 (HEAD 43a43b6) | Free | Its own access | Not built for agents; `api.fxtwitter.com/robots.txt` disallows all (measured) |
| xReader.ai, xtomd, adhx, web2md, reduck | Sites reachable (HTTP 200); traction unknown | Mostly free | Various | Not verified |

PyPI download counts (twitter-cli, agent-reach) could not be fetched (TLS error), so none are given. For
comparison, the npm package `threadreceipt` had 539 downloads from 2026-11-14 to 12-13 and its repo has 0 stars.

## 4. MCP and plugin directories

- **PulseMCP** ([search "twitter"](https://www.pulsemcp.com/servers?q=twitter), 66 results) is the only directory with
  a usage figure (estimated weekly visitors). Top entries: X Docs 57.5k, X API (xmcp) 55.2k, TrendsMCP X 39.5k,
  XQuik 31.5k (search, user lookup, media, monitoring), Twitter (Ryan Mac) 1.9k, Twitter (tangivis, 57 tools, cookie
  auth) 1.9k, ScrapeBadger 1.1k, Social Superpowers (read X and Reddit) 953, XActions 564, EnesCinr 480, twscrape
  234 (the only read-focused thread and reply server, cookie session).
- **Glama** ([search](https://glama.ai/mcp/servers?query=twitter)): its unlabeled numbers match GitHub stars (1,446,
  412, 235, 134), so I don't count them as usage. npm-tagged downloads it shows: agent-twitter-client-mcp 1,939;
  Xquik 694; EnesCinr 402. Measured on npm: agent-twitter-client-mcp had 8,473 downloads last month.
- **Smithery** showed one X entry (arcade/x) with no usage figure. **mcp.so** showed no usable metric.
- **Features offered:** search is in almost every listing, then posting, then timelines (tangivis, twikit, Xquik,
  taazkareem). Bookmarks appear in only two small servers (shubhank-saxena, 06051gmbdg-prog), lists in one
  (Dishant27), and thread or reply reading in about five (jsilets/twscrape, cjkcr and others). Nearly every server
  needs an API key, a paid third-party API, or cookies. None advertises Markdown output, X Articles, or a
  completeness status.
- What this says: people who install X MCP servers mostly want search and monitoring. Reading a specific link is
  under-served, and the servers that do it need a login.

## 5. Gaps: features users ask for that threadreceipt lacks

| Feature | Demand evidence | Feasible without cookies? |
|---|---|---|
| Full author threads without an X token | obsidian-clipper #264 and #835; PH "thread ordering"; the core "summarise a thread" job | **Yes.** Measured: FxTwitter `/2/thread/<id>` returned 5 of 5 posts, and 12 posts on a thread of unchecked length, keyless. ADR 0010 already lists this endpoint as phase 2, not done. It depends on FxTwitter staying up. |
| Replies from others (conversation) | OpenAI Dot thread ("replies, and quote posts"); twscrape-mcp exists for this | **Yes, partly.** Measured: `/2/conversation/<id>` returned 36 replies. Completeness is unknown, so it should report partial. |
| User timeline / recent posts | Monitoring job; PulseMCP top servers; Apify volume | **Yes, partly.** Measured: `/2/profile/claudeai/statuses` returned 19 posts. An earlier call for another account returned 0, so it's unreliable. |
| Search | Agent-Reach #1032; most MCP servers; Will Depue post | **No (free).** FxTwitter search returned 503. Only the paid X API or xAI would work. |
| Quote posts of a post | OpenAI Dot thread | Route exists in FxTwitter code, but it's gated behind the same search experiment (`twitterSearchUnavailable`). Treat as no. |
| Bookmarks export | Five or more extensions and plugins (section 2) | **No.** Needs the user's own session or OAuth user token. Ruled out by the fixed no-cookie rule. (OAuth user tokens on the official API are a separate decision.) |
| Local image files and Obsidian frontmatter | obsidian-clipper #838 and #37 (32 reactions, general); XClipper; PH image question | Yes; images are public media URLs. |
| Image description / OCR | Indirect: screenshots of text in posts (HN 46731688); alt text returned by Agent Reach x-embed | Alt text, yes. OCR or description would be model output and must be labelled as generated, never mixed into source text. |
| Video transcript | XClipper #95 (save video), YouTube transcript is the top-reacted clipper ask (#316, 9) | Video URLs, yes. A transcript means running ASR (cost; must be labelled generated). |
| Batch of links | XClipper batch; Apify usage | Yes (loop over links, within the live budget). |
| X Articles | obsidian-clipper #542 and #676; Apify article actors (372 and 80 users); xtomd | Already supported. Make it more visible. |
| Community Notes | No direct ask found | FxTwitter code references `community_note`, so probably yes. Unverified. |
| Grok answers | No ask found | Out of scope (generated text). |

## 6. Positioning

Words people use: "I can't access that URL" (vendor quote of Claude), "it just returns 403 every time", "only
saves the content of the main post", "only captures the banner image", "Would love for Claude to be able to find +
use this by itself", "a small provenance block … completeness status", "No paid APIs".

One sentence, true today: **"Paste any X link and your agent reads the post or article as Markdown, with no X
account or cookies, and it says plainly when something is missing."** After keyless threads ship: **"…reads the
whole post, thread or article, with no X account, cookies or API key…"**

Why this line: it answers the blocked fetch (the first job), the partial-thread complaints (Obsidian), and the
ban and cookie fear (twitter-cli #2, the Nitter shutdown). It also names the one thing no rival advertises
loudly: an honest completeness status. Back it with the robots.txt fact (threadreceipt.com allows `Claude-User`)
once an end-to-end test in Claude, ChatGPT and Perplexity confirms it.

## Features worth building, ranked by evidence

1. **Keyless full threads via FxTwitter v2 `thread`** (ADR 0010's phase 2). Strongest job, measured to return
   posts, and it removes the "token for threads" gap. Still report `partial` when the count is uncertain.
2. **Confirm the link swap end to end in Claude.ai, ChatGPT and Perplexity, and publish the result.** #105618 shows
   that the obvious alternative (`api.fxtwitter.com`) is refused. This is threadreceipt's clearest edge if it holds.
3. **Obsidian-ready output:** YAML frontmatter plus optional local image download, and author self-reply merge
   (#835). This serves the second job and five clipper issues.
4. **Batch input (several links in one call)** for research and note workflows; cheap to add.
5. **Replies from others (`conversation`)**, clearly marked partial, for "what did people say" research.
6. **Recent posts from one account (`profile/statuses`)** as a light monitoring feature. Measured as unreliable,
   so ship it only with an honest status.
7. **Alt text and media URLs everywhere, with OCR or transcripts only as optional, labelled, generated add-ons.**
   Not worth building: search (no free source), bookmarks (needs login), and Grok summaries (generated text).

## Sources (seen 2026-12-14)

- GitHub: [claude-code #105618](https://github.com/anthropics/claude-code/issues/105618);
  [codex #67634](https://github.com/openai/codex/issues/67634);
  [Agent-Reach](https://github.com/Panniantong/Agent-Reach) (3bf3f00) [#1032](https://github.com/Panniantong/Agent-Reach/issues/1032),
  [#457](https://github.com/Panniantong/Agent-Reach/issues/457), [PR #1070](https://github.com/Panniantong/Agent-Reach/pull/1070);
  [firecrawl PR #5127](https://github.com/firecrawl/firecrawl/pull/5127) (open), [PR #5656](https://github.com/firecrawl/firecrawl/pull/5656);
  obsidian-clipper [#264](https://github.com/obsidianmd/obsidian-clipper/issues/264), [#542](https://github.com/obsidianmd/obsidian-clipper/issues/542),
  [#676](https://github.com/obsidianmd/obsidian-clipper/issues/676), [#835](https://github.com/obsidianmd/obsidian-clipper/issues/835),
  [#838](https://github.com/obsidianmd/obsidian-clipper/issues/838); [twitter-cli #2](https://github.com/jackwener/twitter-cli/issues/2);
  [jina reader #145](https://github.com/jina-ai/reader/issues/145); [runesleo/x-reader](https://github.com/runesleo/x-reader);
  [FxEmbed](https://github.com/FxEmbed/FxEmbed) (43a43b6, `src/realms/api/routes/twitter.ts`);
  [XClipper](https://github.com/zendegani/XClipper) issues #19 to #21 and #95.
- Forums: [Cursor](https://forum.cursor.com/t/is-access-to-x-by-chatgpt-now-blocked/175589);
  [OpenAI community](https://community.openai.com/t/dot-cloud-browser-cannot-open-x-http-403-before-sign-in/1423813).
- X posts (read through the FxTwitter public API): [willdepue](https://x.com/willdepue/status/2126470526034128998),
  [elonmusk](https://x.com/elonmusk/status/2126474787497066621), [irushi](https://x.com/irushi/status/2027368884735709635),
  [shafu0x](https://x.com/shafu0x/status/2026320704635883579), [hasantoxr](https://x.com/hasantoxr/status/2038208459464909068).
- HN: [Algolia API](https://hn.algolia.com/api/v1/search) counts; [Show HN tweet.md](https://news.ycombinator.com/item?id=48268251) (2026-05-25);
  ["Every free method of getting Twitter data is dead or paid"](https://news.ycombinator.com/item?id=47107913) (2026-02-22);
  [Show HN: read threads without an account](https://news.ycombinator.com/item?id=42547538) (2024-12-30, 59 points).
- Directories: [PulseMCP](https://www.pulsemcp.com/servers?q=twitter), [Glama](https://glama.ai/mcp/servers?query=twitter),
  [Smithery](https://www.smithery.ai/servers?q=twitter), [mcp.so](https://mcp.so/search?q=twitter),
  [Apify store API](https://api.apify.com/v2/store?search=twitter), [Obsidian plugins](https://community.obsidian.md/plugins/x-clipper),
  [XClipper on Chrome Web Store](https://chromewebstore.google.com/detail/xclipper/epmmehilhbpkgcjbcohgkmihlalagkho).
- Pricing: [X API](https://docs.x.com/x-api/getting-started/pricing); [xAI x_search](https://docs.grok.com/developers/tools/x-search.md);
  [Thread Reader premium](https://threadreaderapp.com/premium); [tweet.md on Product Hunt](https://www.producthunt.com/products/tweet-md).
- Context: [Nitter on Wikipedia](https://en.wikipedia.org/wiki/Nitter); [TechCrunch 2026-08-25](https://techcrunch.com/2026/08/25/x-sends-cease-and-desist-to-open-source-project-nitter-over-alleged-scraping/);
  [Weir test](https://weirapp.io/blog/can-chatgpt-claude-read-tweets) (vendor).
- Measured on 2026-12-14: robots.txt for x.com, api.fxtwitter.com and threadreceipt.com; FxTwitter `/2/thread`,
  `/2/conversation`, `/2/profile/<user>/statuses`, `/2/search`; npm downloads API.
