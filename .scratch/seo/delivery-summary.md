# threadreceipt: search and discovery review and plan

Status: provisional plan, read-only. Nothing has been changed, pushed or deployed.
Evidence collected 2026-12-13 (local) / 2026-12-14 UTC. The SEO suite used is seo-aeo-geo-ultimate 3.3.0.

## 1. What the project is

threadreceipt turns an X post, thread or article into Markdown or JSON for an agent and labels every result
`complete`, `partial`, `unknown` or `unavailable`, so the agent knows whether it has the whole source. It reads X
only through the official API. It ships on four surfaces:

- the website (live on production, with real links under a $5/month cap);
- `npx threadreceipt` on npm (0.2.0, with provenance);
- the Claude Code plugin, which installs from the repo's marketplace and is waiting on the Claude directory;
- a remote MCP endpoint at `/api/mcp`.

Audience (`research-prior/01-thesis.md`, page plan): coding-agent users, researchers, builders and
knowledge-management users who have an X link and want the real source in their agent. Success, as the founder
defined it on 2026-12-09, is a tool the founder uses weekly that is measurably more honest than the alternatives,
plus a published eval. Stars come second. The thesis also says "don't manufacture engagement or depend on SEO spam";
this plan keeps to that.

## 2. What the suite can do here

The suite has 27 skills, and the `seo` router screens all of them. The table groups what each can contribute to
this project. Full coverage states are in `orchestration-ledger.json`.

| Skill group | What it can contribute here |
|---|---|
| `seo-research` | Query families, search-result intent, and which page owns which query |
| `seo-page`, `seo-content` | Title, meta, H1 and copy for the home page and any new pages; a claim ledger so copy never overstates |
| `seo-technical` | Domain move, canonical, sitemap `lastmod`, caching, favicon, `llms.txt`, Markdown mirrors, crawler-cost safety |
| `seo-schema` | Keep the WebApplication JSON-LD truthful; add a maker entity once one is chosen |
| `seo-sitemap`, `seo-architecture` | Inventory, internal links and a Markdown map once more than one page exists |
| `seo-authority` | Developer-tool "backlinks": MCP registries, plugin directory, awesome lists, Show HN, npm and GitHub metadata |
| `seo-competitor-pages` | A fair comparison or alternatives page built from `audit/repositories.md` and `docs/eval-report.md` |
| `seo-aeo`, `seo-geo`, `ai-search-research`, `ai-visibility-monitor` | Whether assistants (ChatGPT, Claude, Perplexity, Google AI) name threadreceipt when asked how to get an X thread into an agent, measured over a fixed prompt set |
| `seo-agentic` | Can an agent use the site and MCP endpoint unaided: labelled form, accessible states, MCP tool contract |
| `seo-performance` | Search Console and Bing baselines; needs a verified property, which doesn't exist yet |
| `seo-programmatic` | Assessed and declined for indexed per-thread pages (see section 6) |
| `seo-action-plan`, `seo-plan`, `optimise-seo` | Turn approved items into owned, reversible changes and verify them live |
| `seo-local`, `seo-commerce`, `seo-video`, `seo-news-discover`, `seo-hreflang` | Not applicable: no location, products, video, news or second language |

On the industry-expert framing: the suite doesn't use word counts, keyword density, "AI schema" or ranking
guarantees, and it rejects them on purpose. What it applies matches Google's published guidance and mainstream
practice:

- write useful, people-first pages in the words searchers use;
- publish original evidence that others cite;
- keep the technical basics clean;
- earn links and mentions honestly.

## 3. Measured facts (dated captures)

| # | Observation | Evidence |
|---|---|---|
| M1 | Production is `https://threadreceipt.vercel.app`. Canonical, sitemap, OG URLs and the GitHub homepage all point there | curl of `/` head; `gh repo view` |
| M2 | One indexable URL. `sitemap.xml` lists only `/`; `/llms.txt` and `/docs` return 404 | curl status codes |
| M3 | The title, H1 and meta description say "X" only. Visible page text never says "Twitter" or "tweet"; the 10 matches are `twitter:*` meta tags in the RSC payload | curl + grep of visible text |
| M4 | Search results for the category use "Twitter thread / tweet to Markdown" wording: tweet2md, kbravh/tweet-to-markdown, tweet.md, X Thread to Markdown, Apify actors | WebSearch, US, 2026-12-13; summaries, not ranked SERP captures |
| M5 | Sitemap `lastmod` is the build time: it is identical on two fetches, served from cache (`x-vercel-cache: HIT`), with `last-modified` 01:53:28 UTC about a minute after the `lastmod` of 01:52:00. So it changes on every deploy, including docs-only pushes | two fetches and response headers; `app/sitemap.ts` uses `new Date()` |
| M6 | Home page is `force-dynamic`, so it is served `cache-control: private, no-store` and `x-vercel-cache: MISS`; TTFB 0.18 s on one sample | `app/page.tsx:32`; response headers |
| M7 | Icons: `favicon.ico` 48×48, `icon.svg`, `apple-icon.png` 180×180, manifest with 192/512 | head tags |
| M8 | JSON-LD `WebApplication`, free, MIT, `sameAs` GitHub and npm. No maker (person or organization) named anywhere on the page | `app/page.tsx` |
| M9 | `robots.txt` allows `/`, disallows `/api/` (covers `/api/mcp`, a POST endpoint) | curl |
| M10 | GitHub: 0 stars; good description; topics include `twitter`, `mcp`, `claude-code-plugin`. npm keywords include `twitter`, `thread`, `markdown`, `mcp` | `gh repo view`; `packages/core/package.json` |
| M11 | The site description is written out three times (`layout.tsx`, the page JSON-LD, `manifest.ts`) with slightly different wording | source read |

Not measured, so no claims are made about: search volumes, current indexing, rankings, Core Web Vitals field
data, or AI-answer mentions. No Search Console or Bing property exists yet, as far as the repo shows.

## 4. Query families (provisional; demand unmeasured)

| Family | Example wording | Intent fit | Owner page | Track |
|---|---|---|---|---|
| A. Category head term | twitter thread to markdown, tweet to markdown, x post to markdown, convert x thread to text | Strong: this is the product | Home `/` | Leadership (long-term) |
| B. Agent and LLM | read x posts in claude code, twitter mcp server, x link for llm / chatgpt | Strong and less contested | `/agents` (new) or a home section | Nearer-term |
| C. Developer how-to | x api get full thread, conversation_id search misses replies, x api note_tweet long post | Good: original knowledge from the audit and fixtures | `/guide/x-api-threads` (new) | Nearer-term; linkable |
| D. Evaluation and trust | most accurate twitter to markdown, x thread export missing tweets | Good: only threadreceipt has the eval | `/eval` (new, from `docs/eval-report.md`) | Leadership support |
| E. Alternatives | tweet.md alternative, tweet-to-markdown alternative | Moderate; must stay fair and dated | `/alternatives` (new) | Later |
| F. Unroll and save | unroll twitter thread, save twitter thread as text | Mixed: "unroll" is about reading (Thread Reader App owns it), but "save as text or Markdown" overlaps the product | none yet | Founder decision (section 7) |
| G. Brand | threadreceipt | Owned | Home | Defend |

Next step for this table: a dated SERP capture per family, and Search Console data once a property exists.

## 5. Recommendations, in order

### 5.1 Decide the domain first (founder decision, a purchase)

Everything above accrues to `threadreceipt.vercel.app`. A later move means redirects and re-pointing npm, GitHub,
the README, plugin docs and the published MCP URL, and early links and signals then have to carry over. STATUS
already lists threadreceipt.com at $11.90/year. In code, the switch is one variable (`NEXT_PUBLIC_SITE_URL`) plus a
301 from the vercel.app host; use a 308 for `/api/mcp` (or keep it answering there), since a 301 can turn an MCP
client's POST into a GET. Do it before any content or outreach work. Then verify the domain in Google Search
Console and Bing Webmaster Tools, and take a baseline.

### 5.2 Quick fixes to the home page (small, reversible)

1. **Use the words searchers use (M3, M4).** Keep "X", and say "X (Twitter)" once in the title or meta and once in
   visible copy. Candidate wording, pending founder approval:
   - Title: `threadreceipt: X (Twitter) posts and threads to Markdown, with an honest status`
   - Meta: `Paste an X or Twitter link and get the post or thread as Markdown or JSON for your agent, with a status
     that lists any missing posts. Official X API, nothing stored.`
   - Lede: add "X (formerly Twitter)" once.
2. **One description constant (M11).** Move it to `lib/site.ts` and use it in layout, JSON-LD and the manifest.
3. **Truthful `lastmod` (M5).** Drop it, or set it from a dated constant that changes only when page content does.
4. **Status copy in two places.** `page.tsx` hand-writes the four status descriptions in `LABELS` ("Wording
   follows the README"), while `lib/status.ts` holds `STATUS_VIEW` with labels and titles. `reasons.ts` lists
   statuses but has no status-level descriptions, so the descriptions can't come from there. Either move them into
   `STATUS_VIEW` (one web-side source) or add a test that the page and README agree.
5. **Caching (M6), worth testing.** The comment at `page.tsx:31` says `force-dynamic` exists so "turning
   LIVE_CONVERSION off and redeploying takes effect at once". A Vercel env change needs a redeploy, which also
   rebuilds a static page, so `force-dynamic` may not be needed. Today every visit, crawlers included, renders on
   the server and converts the first sample. Try static or ISR on a preview and confirm that the live-off copy and
   the server action's gate still behave. This is a cost and speed gain more than a ranking lever.

### 5.3 A few real pages, each with one job and a maintainer (no page farm)

The product's best search asset is evidence nobody else has. Suggested set, built from content that already exists:

| Page | Source already in repo | Why |
|---|---|---|
| `/eval`: how complete are X-to-Markdown tools | `docs/eval-report.md` | Original data; the claim is limited to heyjello, as the report says |
| `/statuses`: what complete, partial and not verified mean | README, `reasons.ts` (rendered from it) | Answers "why is my thread export missing tweets" |
| `/agents`: use it from Claude Code, MCP or the CLI | README, plugin README | Owns family B |
| `/guide/x-api-threads`: getting a whole thread from the X API, and why you can't prove it's whole | `docs/adr/0002`, the audit, fixtures T22 to T31 | Developer how-to and a linkable asset (family C) |
| `/alternatives` (later) | `audit/repositories.md` (21 repos at pinned SHAs) | Fair, dated comparison; no "best" claims |

Each page gets a `.md` twin, plus `/llms.txt` and `/sitemap.md`. For a tool whose readers are agents this fits the
brand, and it's cheap because the source is already Markdown. The audit found that gitingest publishes `llms.txt`;
the `.md` twins and `sitemap.md` are this suite's convention. None of it is a Google requirement, and it won't by
itself change rankings or citations.

### 5.4 URL-swap entry point (product decision, biggest growth lever, real risks)

Both tools this audience already knows (gitingest, tweet.md) grow through "swap the host in the URL", and the
founder's own workflow uses it for gitingest. Something like `threadreceipt.com/x.com/user/status/123`, returning
HTML for people and Markdown for agents (`Accept: text/markdown` or a `.md` suffix), would make threadreceipt a
link an agent can fetch directly. Constraints that come from this repo's own rules:

- **Cost.** Every fetch is a billed X call against the shared $5/month cap.
- **No indexing, no crawler spend.** Pick one mechanism per goal, because a robots `Disallow` stops crawlers
  from fetching the URL at all, so they never see a `noindex` on it (and can still list the bare URL):
  - to keep crawlers from spending the budget, use `Disallow` on the swap path;
  - to keep the pages out of the index as well, serve `X-Robots-Tag: noindex` from the gate before any X call;
  - either way, keep the URLs out of the sitemap and store nothing, so deleted posts don't linger.

  Before choosing, check current vendor docs on whether user-triggered agent fetchers (the audience for this
  feature) honour `Disallow`. Not checked here.
- **Abuse.** It needs the same per-IP limit and kill switch as the server action.

### 5.5 Authority: where developer tools actually get discovered

Ranked by fit:

1. The official MCP Registry entry for the remote server.
2. The Claude plugin directory (waiting on Verified).
3. Relevant awesome-mcp and Claude Code plugin lists.
4. A Show HN post leading with the eval.
5. A short post on X from the founder showing a `partial` result catching a missing tweet.

All of these are earned or self-listed and none is paid. A GitHub topic or two (`twitter-thread`, `llm`) is free.

### 5.6 AI-answer visibility (measure before claiming)

Freeze 15 to 20 prompts from families A to D, then record monthly whether ChatGPT, Claude, Perplexity and Google AI
answers mention or cite threadreceipt. Keep this separate from Search Console numbers and never blend the two into
one score. Run the first pass only after 5.1 to 5.3 ship, so there's something to measure.

## 6. Declined or deferred

- **Indexed page per converted thread (programmatic).** Declined:
  - it republishes X content as our pages;
  - it conflicts with "nothing stored" and with deletion handling;
  - every page costs an X call;
  - it is thin, duplicate content.
- **FAQ or HowTo markup for rich results.** Not as a tactic; check Google's current docs before adding anything.
- **Blanket AI-crawler allow or block rules.** No evidence they change citations; leave robots as is apart from
  the URL-swap path.
- **Local, commerce, video, news, hreflang.** Not applicable.

## 7. Decisions only the founder can make

1. Buy threadreceipt.com (or another) now, before SEO work? (Blocks 5.1 and the baseline.)
2. Approve the title and meta wording with "X (Twitter)"?
3. Add the four content pages, and who keeps them current?
4. Name a maker on the site (founder, an org, or none)? The thesis leaves "personal vs dedicated organization" open.
5. Build the URL-swap entry point, and under what cap?
6. Go after "save a Twitter thread as text or Markdown" searchers (family F), or stay agent-only?

## 9. How far this review went

All 27 skills were screened and assessed at plan level, and the coverage ledger passes the suite's structural
validator. No specialist's formal protocol ran, and no validated findings bundle or action plan was produced. The
AI-search lanes are held back by this plan's own sequencing (pages first, then measure), not by anything external.
`seo-performance` could start now with a URL-prefix Search Console property on the vercel.app host plus Vercel
Analytics, although that work would partly move with the domain. Images were not formally captured; the page uses
`next/image`, with alt text on the two content prints and empty alt on the decorative hero.

## 8. Next action

Once decision 1 is made: implement 5.2 on a branch, run `typecheck`, `test` and `e2e`, deploy a preview, verify the
head tags and sitemap live, then hand over for a push to `main`. A push deploys production, so it needs a
coordinated go-ahead.
