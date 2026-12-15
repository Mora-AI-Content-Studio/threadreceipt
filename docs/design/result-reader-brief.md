# Result page: reader redesign brief

Written 2026-12-15 from a review of the live result for an X article
(`x.com/michlieben/status/2131360031472017514`, 9 images, 4 chapters), at 1440 and 390 px, on the 0.4.x build. The
founder's notes are in the session that wrote this; the findings below were measured on the page.

## What is wrong now

1. **Convert doesn't reliably bring the result into view.** `submit()` scrolls the result region into view before the
   result exists. In the founder's run (Chrome, dark theme) the page stayed at the hero with the result header just
   below the fold. In a headless run the frame 400 ms after Convert showed a blank viewport with the loading skeleton at
   the bottom, and the result did land in view once it arrived (scrollY 692). Cause not established: diagnose it first.
2. **The hierarchy is upside down.** "What your agent gets" is 13 px muted text (measured); the four receipt row
   titles under it render at body size, visibly larger. The rows read as the main content and the heading as a footnote, which is why the block looks "big".
3. **Two rows contradict each other.** "9 images or videos" has a green check, and "Images and video as links, not
   described" has an info mark below it. They describe the same images. They should be one row.
4. **The status pill lowercases names.** `pill()` in `lib/receipt.ts` lowercases the whole row title:
   "Partial: read through fxtwitter, not x and 1 more".
5. **Everything runs the full card width.** The receipt text and the article both run about 1,100 px wide, about
   180 characters a line. Reading text wants about 65 to 75.
6. **The article is a clipped preview inside a tab.** It sits under the receipt, the actions, the thread offer and the
   tabs, then stops at 14 lines with "Read more". The clamp cuts the first embedded image (a LinkedIn screenshot) in
   half. Article headings are `<p>`, so there is no outline to navigate, and images run full width with no limit on
   height.
7. **The actions do one thing each and say little.** Copy changes to "Copied" for a moment; the downloads give no
   sign. There is no way to hand an agent a link instead of a paste.
8. **The cookie banner covers the actions at 390 px** on first visit (at 1440 it covers the cover image). Keep the
   consent design from ADR 0008; just don't let it sit on the primary actions.
9. **The thread offer is out of date.** "Part of a thread? ... It uses one more X request." Since 0.5.0 a thread is read
   through FxTwitter for free. It is also offered on an article, where it makes little sense.

## Direction

Treat an article, or a thread of more than a few posts, as a document. A single short post keeps today's compact card.

- **Order:** author header with the status pill, then a short receipt, then the document. The receipt becomes a
  compact list (14 px titles, 13 px detail) or one summary line with the detail on demand, held to the reading width.
- **One action bar, sticky at the top of the document while it scrolls:** Copy for your agent, Download .md,
  Download .json, plus "Copy agent link" (the link-swap URL, `threadreceipt.com/<handle>/status/<id>`, which any
  agent can fetch as Markdown). Give each a short confirmation (a toast or inline state), and after a copy say where
  to paste it.
- **The document:** a column of about 68ch. Article headings become real `h2`/`h3` with ids. Figures get a max height
  and keep their alt text caption. No clamp for articles; the page is the reader.
- **Navigation:** on wide screens, Arc Pro `toc-progress` in a sticky aside, built from the article's headings, only
  when there are four or more (its own guidance). This article has about 25 (its Markdown has 25 `#`/`##` lines), so
  it qualifies; keep to two levels. On phones, put it above the document or in a sheet. Threads can use
  the same aside with one entry per post or per chunk.
- **Markdown and JSON stay as tabs** (or a segmented control) beside the reader view, not ahead of it.
- **Scroll:** don't move the page on submit. Show the loading state directly under the field, then scroll to the
  result header once it arrives (respecting reduced motion), with focus moved as it is now.

## Arc components

- **Pro `toc-progress`: use it.** It fits: long article, real headings, scroll position, time left.
- **`rich-text-editor` (free, not Pro): don't use it, even read-only.** It takes Markdown or HTML and renders it, so
  author text that looks like Markdown would become headings and links, which breaks the rule that post text is never
  rendered as Markdown. It also has no images. If its typography is the appeal, copy the reading styles into the
  document column.
- **Pro `card-to-article`: worth a prototype.** A compact result card that opens into the full article with one morph
  and drags back down is close to "pull it up as a reader". Weigh it against a plain full-page document.
- Search Arc for a reader, prose or article block before writing one by hand (the Arc MCP `search_components`).
- Free components already in `components/arc` cover the rest (tabs, segmented control, copy button, code block, JSON
  viewer, badge, alert).

**Pro licence.** Arc's licence (uiarc.dev/license, updated 2026-11-23) allows Pro source in an open-source end
product published on GitHub, as long as the project is not a UI kit, each Pro file keeps the Arc Pro notice, and the
project notes those files are not covered by its own licence. So, before the first Pro file is committed: list it in
`THIRD_PARTY_NOTICES.md`, exclude it from MIT in `LICENSE`/README, keep the notice header in the file, and install it
through the registry with `ARC_PRO_TOKEN` in the environment (never in a file or log).

## Agents and crawlers

What works now: `/index.md`, `/llms.txt`, `/api/mcp` and the link swap, which returns `text/markdown` for any client.
`robots.txt` keeps `/*/status/` out of search indexes on purpose (each hit is a live conversion), and lets user-driven
agents (Claude-User, ChatGPT-User, Perplexity-User) in.

To decide in the redesign:

- Whether a browser opening a link-swap URL should get an HTML reader page (content negotiation on `Accept`) with a
  `<link rel="alternate" type="text/markdown">`, while agents keep Markdown. Check first which `Accept` header agent
  fetchers send; Claude Code's fetch tool already did badly with link-swap links (docs/reach-eval.md), so don't make
  that worse.
- Whether a result gets a shareable URL (`/?url=…`) so a person can send it on. Any such page stays `noindex`.
- The result view itself: real headings, `lang`, alt text and landmarks, so an agent driving a browser reads it in
  order.

## Done when

- At 1440 and 390 px, for the article above, a short post, a 12-post thread and an unavailable post: screenshots in
  `artifacts/screens/web/`, light and dark.
- The receipt and the document hold to the reading width; the receipt has no contradicting rows.
- Convert never shows an empty viewport; the result header lands in view when it arrives.
- `pnpm e2e` and `test/parity.test.ts` pass; e2e covers the action bar, the agent link and the TOC jump.
- A fresh design review (gstack `design-review`) with no access to the builder's context.
