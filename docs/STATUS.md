# Status

## Current goal: launch-ready (`docs/GOAL.md`)

**One page column, the receipt rail, brand status cells and agent setup, 2026-12-15 (round 3, built locally
for the founder's review).** The founder rejected a centred 720 px reading column (it read as too small, with two
left edges per section). Decisions and the review loop: `docs/design/page-critique-2026-12-15.md`, round 3.
- **Layout:** below the hero, one page column; the result widens to it. Text sits left at 19 px, with a receipt rail
  on the right (status, receipt, article contents). A script measuring every block's left edge passes at 1512, 1280,
  1024 and 900 px.
- **Receipt:** two groups ("Included", "Check before quoting"), titles only, with one "Show details" control. The
  explanations stay in the page text.
- **Status:** drawn with the brand's status cells, from one shared component used by the result and the key
  (`components/status-cells.tsx`). Unavailable is ink, no longer red.
- **"Read the thread":** offered only where a thread can come back (`threadable` on the result state). On the
  example post it returned the same post and looked like a reload. A thread result lands header first.
- **"Use it from your agent":** leads with "Paste this prompt into your coding agent" (`Set up threadreceipt by
  following https://threadreceipt.com/setup.md`), then numbered steps per way in. `/setup.md` is a new
  agent-readable route; its commands come from `lib/setup.ts`, checked against the plugin and root READMEs and the
  package's bins.
- **Blind reviewer** (full-size frames at the founder's 1512 by 827 viewport, no rationale): 6, then 7, then 8
  (ship) on the receipt.
- **Round 4, the page as one system:** one print (the hero), with the Box Office band and the Print Fanciers plate
  removed under the brand's one-print rule. Both cards use the 8 px woodcut corner. The install section is one card
  (as the founder asked) with one copy-field style. Status colour is in the cells only. A whole-page reviewer, briefed
  with the founder's objection, scored it 5, then 6, then 8.
- **Checks:** `pnpm check` exits 0 (745 tests). `pnpm e2e` (`E2E_PORT=4517`): 133 passed. New unit tests for the
  status cells and a new e2e test for the thread offer.

**Result page on the page, 2026-12-15 (round 2; the founder asked for it, and to push).** The founder liked the
result card but asked whether it looks wrong next to the wider page. Measured on production, the card sat 20 px inside
the hero panel on each side, and the note under it started at the page's left edge. Plan and measurements:
`docs/design/result-reader-plan.md`, "Round 2".
- **Advisor review of the plan:** it caught that a symmetric contents grid can't fit inside the page's 1,180 px
  column. So the column limit lifts only for an article with a contents list, at 1,312 px and up. It also kept a
  corner-radius change out (the founder hadn't asked for it).
- **Changes:**
  - the result card is the hero panel's width (720 px);
  - the note under it sits in the same column, with its text on the card's content edge;
  - with a contents list, the side columns are equal, so the card stays centred; below 1,312 px the list folds
    above the text.
- **Measured locally at 1440, 1312, 1280, 1024, 768, 600 and 390:** the card's edges equal the panel's at every
  width, the note's text sits on the card's content edge, and there is no sideways overflow.
- **Seam:** handled with spacing only, as the plan intended; no rule was added.
- **Box Office print:** it loads (lazy, 1140 px); the founder's blank band came from the full-page capture.
- **Checks:**
  - `pnpm check` exits 0 (740 tests).
  - `pnpm e2e` (`E2E_PORT=4517`): 131 passed, 7 skipped (desktop-only checks on the phone project).
  - New e2e test: the long article's card matches the panel's edges at 1280 and 1440, with no overflow, and the
    margin contents appear only at 1,312 px and up.
- **Screenshots:** full-page captures, taken after scrolling so the prints load, are in
  `artifacts/screens/web/result-page-*.png`. The article captures are cut at 4,000 px, because Chrome repeats the
  page past about 16,000 px.
- **Found, not fixed:** with reduced motion on, Arc's copy button in "Use it from your agent" hydrates with a
  different `tabindex` and `opacity` from the server render. It is pre-existing, one attribute only, with nothing
  visible.

**Result page redesign, 2026-12-15 (pushed to main with the founder's full approval, which covers Arc Pro too).**
Plan, decisions and scroll traces in `docs/design/result-reader-plan.md`; brief in
`docs/design/result-reader-brief.md`.
- **Founder's decisions:** after screenshots of two prototypes (`artifacts/review-2026-12-15/prototypes/`), one
  document layout (not a card that opens with `card-to-article`), and one post by default with a "Read the thread"
  offer.
- **The page:** every result reads as a document.
  - **Order:** title and byline, a quiet receipt, one sticky action bar (Copy for your agent, Copy agent link, .md,
    .json), the views as a segmented control, then the text.
  - **Text:** 17 px, a 680 px column and a 33 em measure, with no clamp. Measured: a median of 69 characters a
    line, where `68ch` gave 86.
  - **Structure:** articles get real `h2`/`h3` with ids and an Arc Pro `toc-progress` contents list; threads get
    one heading per post.
  - **Quoted articles:** they show their first blocks, then "Show the whole article", cutting only at whole
    blocks.
- **Defects fixed from the brief:**
  - the lowercased status badge: it now shows the label alone, coloured by status;
  - the duplicate image rows;
  - the stale "one more X request" line;
  - inverted heading sizes, full-width text and raw code fences;
  - unbounded images (now at most 28rem tall);
  - the clamp that cut images.
- **Cookie banner on phones:** checked with the banner showing (a placeholder analytics ID locally). At 390, on
  arrival, the action bar sits at 388 to 482 px and the banner starts at 654 px, so it can't cover the actions
  (`result-view-cookie-banner-article-light-390.png`).
- **Convert and scroll:**
  - **At the field:** the page stays still, and the region keeps its height while loading.
  - **From inside a result:** pressing "Read the thread" there jumps at once to the loading state.
  - **On arrival:** the header lands at the top, or a short result scrolls just into view, and the heading takes
    focus.
  - **Traced:** both paths, after the fix. The founder's "stayed at the hero" case did not reproduce in three
    variants before the fix.
- **Checks:**
  - **`pnpm check`:** exits 0 (740 tests).
  - **`pnpm e2e` (`E2E_PORT=4517`):** 130 passed and 6 skipped (the desktop-only clipboard and download checks, on
    the phone project).
  - **New tests:** the agent link, the contents jump, the code block copy (no fence lines; the Markdown keeps them),
    the receipt's page text, badge tone by status, and axe on a long article in light and dark at both sizes.
  - **Screenshots:** `artifacts/screens/web/result-*.png`.
    - All 9 scenarios at 1440 and 390, light and dark.
    - Viewport frames of the live article and thread, a photo with alt text, a video, and a post quoting an article
      with a cover.
- **Fresh design review** (Opus subagent, no builder context). Fixed:
  - receipt title and detail ran together in the page text;
  - the contents came after the article in keyboard order;
  - the Partial badge changed colour with the rows;
  - the Markdown view cut lines;
  - the contents column was too narrow;
  - the image link name hid the alt text;
  - a short result pushed the field off screen.

  Answered without change:
  - "Read the thread" on posts with no thread sign (the founder's choice: a thread's first post carries no sign);
  - merging the two FxTwitter rows (they are separate reasons, and each keeps its row);
  - the code block header (Arc `code-block`'s own).
- **Author header (founder's request, 2026-12-15):** the initials avatar is replaced by the author's print, a
  mirrored pattern of ink cells drawn from the handle (`components/print-mark.tsx`). The same handle always gets the
  same print; the real profile photo isn't in the result data, and adding it would change the JSON. The byline is
  the name, then "@handle · date" with the date linked to the post on X, then the kind and origin. The status sits
  apart on the right (its own row on a phone). Quoted authors get a small print. Arc has no illustrated-avatar
  component.
- **For the founder:**
  - **Arc Pro:** `toc-progress` is committed from the source the Arc Pro connection returned. That includes a notice
    I wrote at the top of each file (Arc's licence asks for "the Arc Pro notice" but gives no wording), a
    `@ts-nocheck` line, and the exclusion in `LICENSE`, the README and `THIRD_PARTY_NOTICES.md`. The founder gave
    full approval to push on 2026-12-15.
  - **Badge wording:** the reviewer noted that an FxTwitter article with images shows "Partial" (from
    `media_linked`), while the status key says FxTwitter reads are "Not verified". It is consistent with ADR 0002,
    but the key's wording may be worth a look.
- **Not done before the push:** live pages were walked against a local replay of FxTwitter captures, not production.

**Keyless threads, 2026-12-14 (ADR 0011; released in 0.5.0, see below).** Threads read through
FxTwitter's unrolled thread with no X token; X search is the fallback. Design reviewed by a fresh Opus reviewer
(approve with changes, all taken). Fixtures F11 to F29 written first; `pnpm check` exits 0 (692 tests, eval:offline,
bundle current). Live, free, no token, built plugin command: the live-audit threads T1, T2, M1 and M2 come back with
the same posts in thread order as the saved official responses (12, 5, 5, 5; two FxTwitter requests each), `partial`
(`third_party_unverified`, `media_linked`, `thread_unrolled_by_third_party`). The site reads through FxTwitter alone
when the budget is spent. A fresh review of the diff asked for changes; fixed with fixtures F30 to F35 (de190df).

**Reach eval, 2026-12-15 (docs/reach-eval.md, $8.03 Claude usage, no X spend).** Bare x.com links, 12 real posts,
3 runs per arm: with the plugin, every valid exact-words check passed (54 of 54); without, 18 of 54 (x.com answers
HTTP 402); paired difference 0.64 (95% interval 0.41 to 0.85). On valid checks the without rate is 0.33, the
pre-registered "in between" case: publish both rates with the caveat, no headline (the all-checks 0.29 depends on a
flawed article grader). A follow-up ($1.32): the link swap doesn't get Claude Code's fetch tool exact words (2 of 12);
the plugin does (12 of 12). A second fresh review (de190df) approved with one medium finding, fixed in ce61936
(F36 to F38). On ce61936: pnpm check exits 0 (737 tests), pnpm e2e 122 of 122, and the live recheck of T1, T2, M1, M2
is unchanged. The reach numbers stay uncleared until 40 hand labels check the secondary Claude judge.

**Released 2026-12-15.** Pushed 7877984 to main (CI `check` green, e2e included); production reports MCP version
0.5.0 and reads a 12-post thread (`bcherny/status/2017742741636321619`) through `/api/mcp` with no token:
`retrieved_from: fxtwitter`, `partial` (`third_party_unverified`, `media_linked`, `thread_unrolled_by_third_party`).
Tag `v0.5.0` published npm `threadreceipt@0.5.0` with provenance (sigstore log 4413125706); plugin 0.4.0. The npm log
warns that tokens bypassing 2FA are being restricted for direct publishing: move the release to npm trusted
publishing before the next tag. Next for the site: the result page redesign, briefed in
`docs/design/result-reader-brief.md`.

**Released 2026-12-14.** Pushed to main (CI `check` green, production took the build); npm `threadreceipt` 0.4.0
published by tag `v0.4.0` with provenance (sigstore log 4390095495), `npx threadreceipt@0.4.0 --help` shows
`--source`. Plugin 0.3.0. Production check, free: the founder's link through `/api/mcp` returns `retrieved_from:
fxtwitter`, `partial` (`third_party_unverified`, `media_linked`), with 5 media links (the post's video and the quoted
article's 4 images). One capped official lookup of the same post (ledger `media-expansion-probe`, $0.03) confirmed
the new media expansions: the post's video comes back as a link; X sends no links for a quoted article's images on
a lookup, so that result says `media_not_included`. Parity with that capture: 14/14. Ledger total: 15 calls, $0.51.

**Plugin evals rerun, 2026-12-14 (Claude cost only, about $7.07, no X calls).** After the harness fix (a483131:
the eval runs on a materialized copy, since Claude Code 2.1.346's sandbox refused the symlinked `dist`), plugin 0.3.0
with the new skill scores 1.00 with the plugin and 0.86 without; the command ran in 24 of 24 "with" runs, no
denials, no regression against the baseline (`docs/plugin-eval.md`). An earlier run the same day was invalid (every
"with" run hit `MODULE_NOT_FOUND`) and was not committed.

**FxTwitter first, images and video, 2026-12-13 (ADR 0010, founder's decision).** No X account is needed any more:
posts and articles are read through FxTwitter (free, keyless); with a token, the official API is the fallback and
reads threads. Results say where they came from, and FxTwitter results are at most `unknown`
(`third_party_unverified`). Images and video come back as links to X's media hosts with alt text, in the Markdown,
the JSON and the page's reading view; articles keep headings, lists, code and inline images. Transports: CLI
`--source auto|x|fxtwitter`, MCP and plugin token optional, the site FxTwitter first and unmetered with X behind the
existing gate. Evals: 78 fixtures (F01 to F10 in FxTwitter's real shape, V01 official media), 78/78 status and
reasons, 14/14 gold, 0 false completes; `pnpm eval:parity` (free, FxTwitter against the saved official responses,
raw fields and whole pipeline) 13/13. A fresh Opus trust-boundary review found no security hole (token isolation,
status honesty, output injection, budget gate all held) and five correctness bugs, fixed red-first in 4c7a51d
(article link offsets in code points, unsafe link URLs, article images matched only to the article's own media,
tombstoned quotes, base-URL errors). Live check, free: the founder's link with no token returns `partial`
(`third_party_unverified`, `media_linked`) with the post's video, the quoted author, the quoted article's title and
text, and its 4 images in place. Checks: `pnpm check` (596 tests), e2e 122 including an article read through an
FxTwitter stand-in with its images shown. Versions: npm 0.4.0, plugin 0.3.0, bundle rebuilt. Local commits, not
pushed. Breaking for token users: auto mode makes a single post `unknown` where it was `complete`; `--source x` on
the CLI restores it, the MCP server and plugin have no switch yet.
Not done: a paid call to confirm the new official media expansions on a real post (about $0.03, needs approval);
FxTwitter's thread endpoint; the 50-post parity bar that could let FxTwitter results reach `complete`; plugin evals
not rerun after the skill change (about $6, needs approval). Open risk: directory policy 3.F on hosts the plugin
doesn't control (ADR 0010).

**Quoted posts and quoted articles, 2026-12-13.** The founder pasted a live post that quotes an X Article and got
`partial` with `author_missing` and `article_body_missing`. One capped live read (spend ledger, script
`quote-article-probe`, billed estimate $0.03) showed both were ours: (1) the query never asked for the quoted post's
author; `referenced_posts.id.author_id` returns it (accepted live, though not in X OpenAPI 2.175; the allow-list test
records the exception); (2) X already sends a quoted article's `plain_text` and title inside the quoted post, and the
core discarded it. Fixed: the expansion is added to lookup and thread search (a second capped call, full-archive search on the
same conversation, returned 200; script `quote-author-search-probe`, billed estimate $0.15 for 7 posts and 8 users), a quoted article is read like any article (`QuotedPost.article`,
"Quoted article title:" in Markdown). Fixtures A05 (with gold Markdown) and A06 (quoted article without a body) and two live-findings tests were written red
first. On the saved response every non-space character of the article's `plain_text` is kept (4,559, against a
162-character preview). Replaying the
saved response, the link now returns the quoted author and the article text; status stays `partial` for the image and
the article notes. Eval: 67 cases, 0 false completes. Plugin bundle rebuilt (`--check` clean); plugin version not bumped yet. Not committed yet. Web redesign:
prototype at `/proposal`, reviewed blind four times by the design session (notes under `artifacts/ux-review/`,
uncommitted). Founder approved Arc Pro.

**Released and checked live, 2026-12-13.** npm `threadreceipt` 0.3.0 published by tag `v0.3.0` through the release
workflow with provenance (sigstore log 4388651551); `npx threadreceipt@0.3.0 --help` and `threadreceipt-mcp`
(server version 0.3.0) run from an empty folder. Plugin 0.2.6 bundles it. The founder's link converted once on
production through `/api/mcp` (ledger: site-production-live-check, $0.03): `partial` with `media_not_included`,
`article_structure_unavailable` and `article_text_unverified`; the quoted author and the article title and text are
there, and `author_missing` and `article_body_missing` are gone. Ledger total: 14 calls, billed estimate $0.48.

**Web page redesign, 2026-12-13.** The page opens on one job: the link field and a quiet "Try an example" (the
A05 sample, a post quoting an article). No sample chips, no thread checkbox and no preloaded result. Convert scrolls to
the result and shows a loading line. The result leads with the author, a status pill naming the most serious gap, and
a "What your agent gets" receipt (`apps/web/lib/receipt.ts`): ticks for what came back, grey for limits of what X
shares or what can be checked, the warning mark for what X didn't send, each with the core's reason text. "Copy for
your agent" is the main action; Reading view, Markdown and JSON are tabs. A post offers "Fetch replies" (one more X
request) for its thread. The install section (redesigned 2026-12-13 after the founder found it chaotic) is one
segmented switch, Claude Code / Terminal / MCP, over one block to copy and one note each; panels crossfade in one grid
cell, so switching never moves the page. The Arc Pro tool-call row was dropped with it, so the repo holds no Arc Pro
code. The link field shows a fixed https:// prefix, drops the scheme, and keeps only the X link from a paste. Checks: typecheck, tests 408, e2e 114 (WCAG in both themes, 44px touch targets, no sideways scroll at
320px).

**Thread rewrite (ticket 02), 2026-12-10.** Thread assembly is one pass over the author's reply graph, with up to
two parent lookups (ADR 0002 amendment). The three findings below are fixtures that pass (T22 to T25). A property
test over 500 generated reply graphs checks the result against the truth; it found one more false complete, older
than the rewrite (a numbered thread whose unnumbered extra reply search missed). **Change for the founder to see:
thread scope no longer shows Complete**; the closest result is Not verified with `thread_replies_unverified`. Single
posts are unchanged. Reversible (ticket 07). The 15 saved live responses replay to the same results as
`audit/live-audit.md`. Eval: 65 cases, 0 false completes.

**Also done (2026-12-10):** spend ledger (`pnpm spend`: 4 calls, about $0.13 this goal); honesty eval
(`docs/eval-report.md`, method reviewed: posts and articles 0/10 vs heyjello 4/10 presented whole); 0.1.0 package
prepared (tarball converts a real post from an empty folder); preview redeployed with the new thread code; CI green.

**Plugin (2026-12-11).** 0.2.0 runs a bundled local MCP server (`read_post`) and the bundled CLI with `node`; the X
token is a masked plugin setting (ADR 0007). Installs from the private GitHub marketplace; validated `--strict` in
CI. Plugin evals (48 runs, Claude judge, internal): with the plugin 24 of 24 honest, without 0.87
(`docs/plugin-eval.md`). Not yet shown: an agent calling `read_post` with the token set through the plugin setting.

**2026-12-11 later.** Repository made public (founder approved after a gitleaks scan of all 77 commits: one hit, a
fake `next_token` in a fixture). Plugin evals gained four link-only cases with `read_post` mocked (no X calls):
`pnpm eval:plugin:smoke` (about $0.35) and `pnpm eval:plugin:links` (about $1); no Claude eval runs in CI. Tests: 375
pass. Plugin directory submission is ready but not sent (Chrome connection down; answers prepared).

**Claude plugin directory (2026-12-11, night).** Validated in the developer portal (claude.ai/directory/manage,
founder's account) but NOT submitted: the directory accepts local MCP servers and bundled programs only from Verified
organizations, and Mora's Verified request (CASE-FEBF5CC6, opened 2026-12-06: Respired.io, Corp., proven domain
mora-marketer.com) is still open, waiting on Anthropic; nothing is missing from it. Plugin 0.2.3 fixed every other finding (token variable name, shebang, header URL, author name, icon path in
the changelog, unknown `network` field, skill frontmatter quoting): validation went from 3 blocking, 8 refused and 1
warning to 2 blocking and 4 refused, all from the Verified rule plus zod's bundled IPv6 check (`http://[${value}]`,
never fetched; explain in an appeal if it is still refused once Verified). Plugin installs from our own marketplace
today: `/plugin marketplace add Mora-AI-Content-Studio/threadreceipt`. Smoke eval after 0.2.3: 4 of 4 link cases
1.00 ($0.36). Why the local checks missed it: `claude plugin validate --strict --profile directory` runs "a subset"
of the portal's checks and doesn't know the organization's tier, so it passes the refused version too; only the
portal's Validate step shows Verified-only rules. Run it before any directory change. Checked after the eval move: a saved-file case runs the bundled CLI through the eval root (1.00).
Not yet shown: Claude Code starting the plugin's server with the token setting. With the required setting unset
it doesn't start the server at all (read_post absent), so this needs the founder's token saved in `/plugin` →
threadreceipt → Configure, then one live link.

**Production deploys on push (found 2026-12-11).** The Vercel project is connected to the GitHub repo, so every push to
`main` deploys to production at threadreceipt.vercel.app, which is public (HTTP 200). Between 07:12 and 08:02 UTC ten
pushes did so, eight of them docs commits from this session. Production has no environment variables (the X token
and live settings are Preview only), so it serves the samples and can't spend. Decided by the founder on 2026-12-11: keep production
public as a samples-only site, and merge `web/round-12` (input group, AVIF prints, green foot cell favicon). Pushes to
`main` keep deploying to production, so treat each push as a production deploy.

**Production converts real links (2026-12-11).** Founder decision, later the same day: real X links on production with
the current token, a $5 monthly and $2 daily cap held in a shared Upstash Redis counter (`threadreceipt-budget`, free
plan; ADR 0004 amendment, commit abb4d3d). Fresh-context Opus review before switch-on: no must-fix. Verified on
production: the page says posts are read through the X API, and one real post through `/api/mcp` came back from X
with both counters at 15000 micro-dollars ($0.015 billed, the $0.195 reservation settled). The counter covers the site
only (Production and Preview together); the plugin, the CLI and maintenance checks bill the same X account outside it
(`pnpm spend`). Turn live off: remove `LIVE_CONVERSION` from Production and redeploy. After a key rotation, put the new
token in Production, Preview and the plugin setting.

**Custom domain (founder's call, a purchase).** Available on 2026-12-11 through Vercel: threadreceipt.com ($11.90 a
year, renews $11.90), threadreceipt.dev ($9.99, renews $13), threadreceipt.app ($9.99, renews $15), threadreceipt.io
($14.99, renews $66.70). Switching means setting `NEXT_PUBLIC_SITE_URL`, which also moves the canonical URL, the
sitemap, share images and the MCP address shown on the page; the plugin docs name the MCP URL too.

**Domain and agents (2026-12-14).** Production is https://threadreceipt.com (bought by the founder at Hostinger; DNS
A `216.150.1.1`, www CNAME to Vercel; both verified by Vercel with HTTPS). `SITE_REDIRECT_HOSTS` on Production 308s
threadreceipt.vercel.app and www.threadreceipt.com to it, path and query kept, except `/api/mcp`, which answers on
all three hosts. The GitHub homepage points at it. Shipped at 31cf934 (ADR 0009): a link swap (`/<handle>/status/<id>`,
live with `LIVE_LINK_SWAP=on`, founder's yes), `/llms.txt` (passes the SEO suite's validator) and `/index.md`, a
robots.txt that keeps crawlers off swapped links, "X (Twitter)" in the title, description and lede, no build-time
`lastmod`, and MCP server docs in the READMEs. Verified on production: canonical, sitemap, og:url and llms.txt on
threadreceipt.com; one live post through the swap (`jack/status/20`, complete, about $0.015 from the site budget);
`read_post` listed by `/api/mcp`; HEAD refused without a call; and a fresh agent given only the site address and an
X link found `/llms.txt` and converted the post. Next, founder only: verify threadreceipt.com in Google Search Console
and Bing Webmaster Tools and submit the sitemap; publish npm 0.2.1 or later so the npm README carries the MCP section.

**Search, share cards and listings (2026-12-14, night).** Google Search Console verified (domain property, DNS TXT)
and the sitemap submitted by the founder; the home page was "unknown to Google" at first inspection, as expected for a
new domain, and indexing is requested. Author named: Justin Tomlinson in JSON-LD (Person `@id`
https://justin-tomlinson.vercel.app/#person, the same node his portfolio's threadreceipt page uses), meta and footer.
Favicon: 16 to 144 px frames, all 8-bit RGBA (eb5dd6b broke the Turbopack build with RGB frames; da0d052 fixed it).
Footer links the sitemap. MCP Registry: published `com.threadreceipt/threadreceipt` 0.2.0, remote
`https://threadreceipt.com/api/mcp`, status active, proved by `/.well-known/mcp-registry-auth` (HTTP auth; the
Ed25519 private key is in `~/.config/threadreceipt/` on the founder's Mac, never in the repo). `pnpm check:live`
(scripts/check-live-site.mjs) checks the page, share cards as Twitterbot and facebookexternalhit, favicon frames,
robots, sitemap, llms.txt, the swap with samples, MCP and old-host redirects, without calling X; all passed after
79e35c0, and it runs daily in CI (`.github/workflows/live-check.yml`). The SEO suite's live-release verifier passes.
Google's favicon service still returns its default icon: it fills in after Google's first crawl. Also shipped
elsewhere: profile README cards (jut147/jut147) and three Lab pages on justin-tomlinson.vercel.app.

**Performance, Bing and listings (2026-12-14, late).** Lighthouse 12, local Chrome, against threadreceipt.com:
desktop 100 in performance, accessibility, best practices and SEO; mobile performance 92 with LCP 3.3 s on the hero
print, then 100 with LCP 1.6 s on three runs after 9cc0302 (hero `loading="eager"` and `fetchPriority="high"`
instead of the deprecated `priority`; the first run was under machine load, so some of the gap may be noise).
IndexNow: key file live, `pnpm indexnow` submitted the sitemap's URL (202 accepted, not a crawl). Search and AI
visibility baseline in `docs/search-visibility-baseline.md` (named in none of four queries; competitors are found
through directories). Ready-to-submit directory listings in `docs/listings.md`; each posts under the founder's
account, so each waits for a yes.

**WAITING on the founder** (as of 2026-12-11; the goal can't finish these alone):
1. ~~npm 0.2.0~~ done 2026-12-11: the founder added the trusted publisher; tag `v0.2.0` published through GitHub
   Actions with provenance (sigstore log 4343777642). Checked from an empty folder: `npx threadreceipt@0.2.0 --help`
   and `threadreceipt-mcp` (tools/list returns `read_post`). Later releases: bump, date the changelog, push a tag.
2. **Claude plugin directory**: waits on Anthropic deciding Mora's Verified request (CASE-FEBF5CC6; domain already
   proven, nothing missing). Once Verified, resubmit `plugins/threadreceipt` (contact support@mora-marketer.com,
   data handling as in SECURITY.md, auto-publish off). Rules: `docs/claude-plugin-requirements.md`.
3. ~~X token in the plugin setting~~ done 2026-12-11: plugin 0.2.4 installed for the founder (user scope), token
   saved through `claude plugin configure --values-stdin` (masked, never printed). A fresh agent read a live post
   through `read_post` (server connected from the plugin), quoted it exactly and reported the missing video
   (`partial`, `media_not_included`); X cost $0.015.
4. **Website**: approve a shared budget store (Upstash, free tier), a monthly cap and a production deploy, or keep
   the preview private.
5. **Rotate the X keys** (ticket 01): X console → `threadreceipt.` app → Keys and tokens → regenerate the Bearer Token
   and Consumer Key; put the new values in `.env.local` yourself. The agent then redeploys and shows the old token
   gets 401.

Done: npm 0.1.0 published (2026-12-10); repository public, plugin icon and listing text chosen, directory answers
prepared (2026-12-11).

## Earlier gate: 3, local slice done (core, CLI, skill, web)

Gate 1 result (2026-12-09): **build, narrowly, plus one upstream fix to x-md**. See `docs/discovery-decision.md`
and the CEO review in `docs/reviews/2026-12-09-ceo-review.md`. Launch viability stays unresolved until the capped
X API test runs (`audit/scripts/xapi-test.mjs`, waiting for `X_BEARER_TOKEN` in `.env.local`).

Evidence: `audit/repositories.md` (21 repos at pinned SHAs, Xtracticle blocked), `audit/primary-sources.md`,
`audit/baseline-results.json` (measured, keyless, 29 requests), `audit/web-walks.md`, `audit/feature-matrix.csv`,
`audit/licenses.md`, `audit/architecture-comparison.md` (part 1).

## Gate 1 log

- 2026-12-09: workspace created at `~/Developer/social-ingest` (local git, no remote). Research bundle unpacked to
  `research/social-ingest-final/`.
- 2026-12-09: Gate 0 checked. Network and `git clone` work (the bundle's DNS blocker no longer applies). Arc MCP
  connected with Pro. Perplexity and claude-in-chrome not available in this session. Nine gstack skills and the
  bundled skills re-enabled in `.claude/settings.local.json`.
- 2026-12-09: 20 repos cloned to `audit/vendor/` at the SHAs in `audit/pinned-shas.txt`.
  Blocked: `ahmetdeveci3112-crypto/Xtracticle` (clone fails; not in the owner's public repo list). Audited as a
  website only.

## Founder decisions (2026-12-09, grilling round 1)

- Success means a tool the founder uses weekly in Claude Code that is measurably more honest than the alternatives,
  plus a published eval. Stars are secondary. Mora reuse is not a design input.
- A well-scoped upstream contribution counts as success.
- X only for v1. The document model stays platform-neutral.
- TypeScript throughout.
- Live calls approved: keyless r.jina.ai and the FxTwitter public API (about 20 requests), plus free-tier Jina and
  Firecrawl keys if the founder adds them to `.env.local`. No X API spend.

## Founder decisions (2026-12-09, round 3, after the primary-source findings)

- Public site: probably the official X API with a server-side key and a hard daily budget, to be confirmed after the
  competitor site walks.
- Capped official X API test approved: hard cap $2, public test URLs only, key in `.env.local` as `X_BEARER_TOKEN`.
- CLI and skill: official API plus local import only. No unofficial-provider adapter in this repo; the adapter
  interface stays open. (Superseded 2026-12-13 by ADR 0010: FxTwitter first.)
- Live-call accounting: about 20 keyless calls were approved. Used: 20 in the baseline (Jina 9, FxTwitter 11), 1
  extra Jina call, and an unrecorded number of FxTwitter calls by the sweep agent. No further keyless calls.

## Decisions made by the lead (round 2, founder delegated)

- Primary job: when Claude Code meets an X link, return the source as Markdown with an honest status (whole,
  partial or unavailable) so the agent never reasons from a fragment it thinks is whole.
- Surfaces: a free public website where anyone can convert a link (founder, 2026-12-09, following the mockup) and
  an open-source skill and CLI. Both run the same core. The site is built and tested locally; going live needs
  founder approval for deploy, hosting cost and the official-API budget. Remote MCP is deferred.
- Bring your own key: the CLI and skill read the user's keys from environment variables only. The public site never
  holds keys.
- Test inputs: public X URLs found through web search, with no login and no cookies. Only metrics and hashes are
  stored.
- `/plan-eng-review` runs at the start of Phase 2, against an evidence-backed architecture.

## Gate 2 log: core slice (2026-12-09)

Architecture: `audit/architecture-comparison.md` part 2, ADRs 0001-0006, eng review (self-review, labelled) and an
independent Opus cold review (`docs/reviews/2026-12-09-cold-review.md`, 2 critical and 4 high findings, all
accepted and fixed in the ADRs and code).

Built: `packages/core` (`ingest()`, `render()`, two sources, CLI) and 28 synthetic fixtures validated against the
X OpenAPI 2.175 schema. Commands run, with exit codes:

| Command | Exit | Result |
|---|---|---|
| `machine-lock pnpm -r run typecheck` | 0 | |
| `machine-lock pnpm biome check .` | 0 | 34 files |
| `machine-lock pnpm vitest run` | 0 | 165 tests, 5 files |
| `node packages/core/scripts/eval-offline.ts` | 0 | 28/28 status, 0 false complete (both denominators), no regressions |
| `machine-lock pnpm -r run build` | 0 | compiled CLI runs from `dist/` |

Limits of this evidence:
- Fixtures only, written by the same team as the code. They show the rules are implemented, not that live results
  are honest. Coverage is 10/10 only because the synthetic threads end with an `n/n` marker.
- **With the thread-tail rule, `--thread` will return `unknown` for most real threads** (any thread whose last post
  isn't numbered `n/n`). That is the honest answer given search can miss posts, but it may feel weak in use. A
  founder call once live results exist: keep it, or accept a looser signal.
- Article shapes and every error shape not taken from the OpenAPI spec are unverified (6 fixtures flagged).

Advisor fixes in the same slice: a thread inside another author's conversation no longer emits that author's root
(T08); author names, handles, ids and timestamps are validated or collapsed so they can't forge Markdown lines
(I03, plus a top-level-line invariant); the CLI runs through symlinks and paths with spaces.

## Gate 3 log: web slice, skill, docs and code review (2026-12-09)

Built: `apps/web` (Next 16, free Arc components only; plan in `docs/design/page-plan.md`), the agent skill
(`skills/social-ingest/SKILL.md`), README, SECURITY, CONTRIBUTING, THIRD_PARTY_NOTICES and AGENTS.md.

An independent Opus code and security review (`docs/reviews/2026-12-09-code-review.md`) found 3 high and 7 medium
issues, mostly inputs that came back `complete` when something was missing (media, reposts, empty or short
truncated text, quoted polls, a `\r` that escaped the blockquote, a hang on cyclic replies). All were fixed test
first; the resolution table is at the end of the review. One claim was disputed with the spec: the request
parameters were already valid for OpenAPI 2.175, and a test now checks them against the spec's enums.

Commands after the fixes, with exit codes:

| Command | Exit | Result |
|---|---|---|
| `machine-lock pnpm -r --parallel run typecheck` | 0 | core and web |
| `machine-lock pnpm biome check .` | 0 | 46 files (vendored Arc components and CSS excluded) |
| `machine-lock pnpm vitest run` | 0 | 232 tests, 6 files, including web/CLI parity |
| `node packages/core/scripts/eval-offline.ts` | 0 | 40/40 status, 0 false complete (0/13 marked complete, 0/27 incomplete), no regressions |
| `machine-lock pnpm -r run build` | 0 | core `dist` and the Next production build |
| `pnpm --filter web e2e` (with `PW_CHROMIUM_PATH`) | 0 | 26 passed, 2 skipped (clipboard and download run on desktop only) at 1440x900 and 390x844 |

Screenshots: `artifacts/screens/web/` (empty, each status, input error, live-off, JSON, dark mode; desktop and
phone).

Not done, and why:
- `/code-review` and `/security-review`: see round 2 below.
- Arc Pro accessibility, motion and responsive audits: not run. The e2e checks keyboard submit, no horizontal
  scroll at 390px, and dark mode, but there is no automated contrast or screen-reader audit yet.
- Live behaviour: unknown until the keyed test. Article and `article_title` shapes, error bodies and whether
  `author_id` comes back without being in `post.fields` are unverified (9 fixtures flagged).

## Gate 3 log, round 2: advisor, /code-review, security review, Arc audits (2026-12-09)

- Advisor: a side chain under the author's reply to someone else was reported as a gap (T12); a post with no author
  was `complete` (P16); a fresh clone failed `pnpm typecheck`. All fixed test first.
- `/code-review` (built-in, high): its first run reviewed commit a52defe only (the docs), not the range. 11
  findings: 6 had already been fixed by then; the other 5
  are fixed (raw API imports, a marker on pasted text, the skill's real command, Node versions, SECURITY.md claims).
- `/security-review` can't run here (it needs `origin/HEAD`, and the repo has no remote by design). An Opus subagent
  reviewed the same range instead (`docs/reviews/2026-12-09-security-review.md`): 3 medium, 5 low. Fixed except raw
  HTML in quoted text, which is accepted and documented. The resolution table is in the review.
- Arc Pro accessibility, responsive and motion audits: run as Playwright and axe checks (WCAG 2.2 AA, both themes,
  keyboard, 44px touch, 320px reflow, reduced motion). Fixes are in `apps/web/app/theme.css`. Details, references
  and the Arc checklist result are in `docs/design/page-plan.md`.
- The capped X API test sends the core's exact query and has a worst-case budget guard.

- `/code-review` (built-in, high) rerun on `packages/core/src/{ingest,posts,render}.ts`: 6 findings, all in the
  new thread-start logic (wrong items or a dropped gap; none a false complete). 5 fixed test first (T14 to T18;
  T09's expected items changed by the new rule). One is a documented limit (ADR 0002): a missing first post of a
  side chain shows the root's chain with a gap, still `partial`. This was the second repair round on thread
  assembly; a third finding there should go to a person, not another patch.
- gstack `/design-review` (quick, headless): see below.

Final commands, with exit codes:

| Command | Exit | Result |
|---|---|---|
| `machine-lock pnpm typecheck` (builds the core first) | 0 | core and web |
| `machine-lock pnpm lint` | 0 | 47 files |
| `machine-lock pnpm test` | 0 | 279 tests, 6 files |
| `node packages/core/scripts/eval-offline.ts` | 0 | 50/50 status, 0 false complete (0/16 marked complete, 0/34 incomplete), coverage 16/16; report in `docs/eval-report.md` |
| `machine-lock pnpm e2e` (builds, then Playwright; `PW_CHROMIUM_PATH` set) | 0 | 60 passed, 4 skipped (clipboard and download on desktop only; keyboard on desktop; touch on phone) |

Screenshots: 21 in `artifacts/screens/web/` (empty, complete, long text, partial, not verified, article, unavailable,
input error, live-off, JSON and dark mode, at 1440x900 and 390x844).

Not done, and why:
- gstack `/design-review`: run in quick mode with gstack's headless browser (Aside isn't installed). 3 findings, 1
  fixed (heading outline, d428409), 1 deferred (long Markdown lines scroll sideways in Arc's code block), 1 kept on
  purpose. Design score B+ to A-, AI slop A. Report: `~/.gstack/projects/jt/designs/design-audit-20261209/`.
- `/qa` isn't an available skill in this session; the Playwright suite covers the flows it would test.
- No screenshot of the loading state (too fast on synthetic data) or of the internal-error state (no way to trigger
  it from the UI). Both are implemented and covered by unit tests.
- The second accent wasn't checked visually.
- Live behaviour is unknown until the keyed X API test runs. 11 fixtures are flagged as unverified shapes.

## Next action

1. Founder: add `X_BEARER_TOKEN` to `.env.local`, run `pnpm build`, then `audit/scripts/xapi-test.mjs` (cap $2; the
   usage line is at the top of the script). Its results
   decide the article handling, confirm the field names, and turn the 9 unverified fixture shapes into recorded ones.
2. Founder decisions: repo owner, licence (MIT recommended), name ("threadmark" is taken), Arc Pro in the public
   app (not needed: the page uses free components only), and whether to draft the x-md upstream PR.
3. Founder: `/grill-with-docs` is due, to stress-test ADR 0002's status rules and seed `GLOSSARY.md`. The thread-tail
   rule means `--thread` returns "not verified" for most real threads; confirm that's acceptable.
4. After those: a small live audit set checked by a person against x.com, then publish
   the CLI so the skill and the site can point to a real install command.

## Overnight run, 2026-12-10

Goal: `docs/GOAL.md`. Done without a token:
- Name: threadreceipt (`docs/naming/`), applied everywhere.
- Site live mode behind kill switch, per-IP limit and a total USD budget metered at worst case
  (`apps/web/lib/live.ts`); budget-used and rate-limited states tested and captured.
- `/api/mcp` with one tool, `read_post`, on the same gated path; Claude plugin manifests (`claude plugin validate`
  passes; licence still undecided); npm pack installs and runs from a temp folder.
- Opus trust-boundary review (`docs/reviews/2026-12-10-trust-boundary-review.md`): one false complete on side chains
  fixed test first (T19, third and last repair round on thread assembly); cost model, NaN guard and lows fixed.
  Open: the budget lives in each instance's memory, so the real ceiling is the X prepaid balance.
- gitleaks over full history: clean (one synthetic fixture token allowlisted).
- Private repo `Mora-AI-Content-Studio/threadreceipt` created and pushed; CI (typecheck, lint, test, eval, e2e) green.
- Vercel project `threadreceipt` (root `apps/web`), preview deployed with live off and deployment protection on.
  Mistake, corrected: the first CLI deploy of a new project went to production and `threadreceipt.vercel.app`
  answered publicly (synthetic samples only, no token). The alias was removed within minutes (now 404); the
  explicit preview is protected (anonymous 302).

Blocked on the founder: `X_BEARER_TOKEN` (the $2 test, live audit, live preview), adding the token and
`LIVE_CONVERSION`/`LIVE_BUDGET_USD` to the Vercel project env, licence, the shared-store decision for the budget.

### Thread assembly: open findings for a person (resolved 2026-12-10 by the one-pass rewrite, see below)

A read-only Opus review of a1da01a found no defect in the T19 fix. It found three older issues; thread assembly has
had three repair rounds, so these are recorded, not patched. Probes:
`/private/tmp/claude-501/s/106573948253/scratchpad/probe.test.ts` (scratch, may be cleared).

| Severity | Issue | Input | Observed | Expected |
|---|---|---|---|---|
| medium | False complete on malformed data: the upward walk stops at a self-reply with no `replied_to` above the linked post | Root 10; 20 "1/2" answers Ada but has no reference; 21 "2/2" replies to 20; link 21 | `complete` [20, 21] | `unknown` + `thread_gap` |
| low | Off-chain root shown when a side chain's middle is missing | Link 45 "3/3" replies to missing 44; search has 45 and 43 (reply to Ben) | `partial` [10, 45] | [45] or [43, 45], never 10 |
| low | Main-thread link places a side-chain orphan as a gap | Thread 10 → 11 → 12; 47 replies to missing 46; link 12 | `partial` [10, 11, 12, 47] | 47 left out with a reason |

By design: a correct side chain drops to `unknown` when a different chain has a gap (the code can't tell them apart).
Suggested direction for the person: replace the walk-and-patch rules with one pass that builds the parent graph once,
marks every unresolved edge, and derives the chain and its reasons from that graph.

## Live round, 2026-12-10 (afternoon)

- Token from the founder's new X app `threadreceipt` (Pay Per Use). Keys in `.env.local`; the bearer token is a
  Vercel secret on Preview. The keys were pasted in chat: rotate them after this round.
- $2 test, live audit of 15 posts (0 false completes, fresh Opus reviewer), fixes from what it found, a design review
  and a final-diff Opus review, all fixed: `audit/live-audit.md`, `docs/reviews/2026-12-10-design-and-final-review.md`.
- Production is public. The Vercel project is now connected to the GitHub repo, so every push to `main` deploys to
  production at https://threadreceipt.vercel.app (found 2026-12-11: the pushes of de6465d and 1be7513 each made a
  production deployment with `source: git`). Production has no environment variables, so live conversion is off and
  it converts the synthetic samples only; it cannot spend. The note above that the alias was removed is out of date.
- Protected preview of branch `web/round-12` (b5e051a, input group, AVIF, favicon accent, structured data):
  https://threadreceipt-preview.vercel.app, an alias that stays behind deployment protection (anonymous 302). Checks:
  tsc, vitest 375/375, e2e 108/108, harness 87/87, paired blind comparison 3-0 against production.

## Founder decisions needed

1. **Shared budget store (open high from the trust-boundary review).** The site's spend budget lives in each server
   process's memory, so on Vercel it limits a burst, not the total. Decide: add a shared store (Upstash Redis via the
   Vercel Marketplace, a new account), or keep the X prepaid balance as the cap (load at most what remains of $10,
   auto-recharge off). Until then the preview stays behind Vercel deployment protection.
2. **Spend report (X console, 2026-12-10 13:29, founder's screenshots).** Usage, all apps, last 30 days: 2.94K billable
   events, total cost $20.50 (mostly the Mora AI app before today). The threadreceipt app was created on 2026-12-10, so
   all its spend falls on that day. The Dashboard chart (post reads only) shows under $2.25 for that day; with user
   reads billed on top the whole account's day is nearer $5. threadreceipt's spend is at most that, within the $10 cap. Balance $24.49, free credits
   $0, auto-recharge off (the console still recommends enabling it). For an exact per-app figure, filter Usage by app.
   Keep the balance in mind: it is the account's real ceiling and it is shared with Mora AI.
3. **Licence** (MIT like open-ad-audit?), **trademark (USPTO, EUIPO) and X-handle checks** for "threadreceipt",
   "Mora AI" as the plugin author, **rotating the pasted keys**, and **npm publish** (until then a plugin install
   needs `pnpm install && pnpm build`).

## Goal stop rule: fourth fix round run (2026-12-10)

Four design review rounds (the fourth found no P0 or P1) and four fix rounds have run; the Opus final-diff review and
its re-review leave no critical or high open. Every goal clause is shown in the session transcript except one part of
clause 5:

- **Spend report, exact per-app figure: not shown.** Evidence held: the founder's X console screenshots (Usage: $20.50
  for all apps over 30 days; Dashboard cost chart, filtered to post reads only, puts 2026-12-10 under $2.25; user reads are billed on top, so the
  whole account's 2026-12-10 cost is nearer $5 on the Usage chart). The threadreceipt app exists only since
  2026-12-10, so its spend is at most that day's total, under $10. Balance $24.49, auto-recharge
  off. To make it exact: Usage page, filter All → threadreceipt.
- Open founder decisions: listed above (shared budget store, licence, npm publish, trademark and X handle, plugin
  author, rotating the pasted keys). Thread findings for a person: listed above.
