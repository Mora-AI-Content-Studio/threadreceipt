# Result page: critique and redesign brief

Written 2026-12-15 from the live site (production 0.5.0) at 1440 px light and dark and at 390 px, across nine
results: the founder's article (`x.com/michlieben/status/2131360031472017514`, 9 images, about 25 headings, 7 code
blocks), a live 12-post thread link (`x.com/bcherny/status/2017742741636321619`), and the site's samples A05, P05, P02,
T31, I01, A01 and E01. Screenshots: `artifacts/review-2026-12-15/` (1x; file names are `<case>-<theme>-<width>`).
Styles below were read from the page with `getComputedStyle`, not estimated.

## The result card from top to bottom

| Part | What it is now (measured at 1440) | Problem |
|---|---|---|
| Card | 1,140 px wide, 20 px padding, radius 20, white on cream | Every line inside runs about 1,100 px. The hero field above it is 672 px, so the result is far wider than the tool that made it |
| Author header | 48 px avatar, name and handle, meta line "Article · Dec 11, 2026 · Live, through FxTwitter", then the status pill | Fine in shape. The pill text is broken (below) |
| Status pill | "Partial: read through fxtwitter, not x and 1 more" | `pill()` in `lib/receipt.ts` lowercases the whole row title, so names lose their capitals. It also repeats a receipt row word for word |
| "What your agent gets" | 13 px, weight 500, grey | The section heading is the smallest text in the section |
| Key line | "a limit of what X shares or what can be checked" with an icon | A legend for icons that already sit next to their text. Lowercase sentence that reads as a stray caption |
| Receipt rows | Title 16 px weight 500 black (`.rowTitle` sets no size, so it inherits the browser default), detail 13 px grey, about 64 px per row, 2 to 6 rows | The rows are the loudest thing on the card, louder than the article title (17 px grey). Six rows on A05 take 650 px before any content. Detail lines run full width |
| Contradicting rows | "9 images or videos" (check) then "Images and video as links, not described" (info) | Two rows about the same images, one says good and one sounds like a warning |
| Actions | Three 40 px buttons, radius 14, 13 px text: "Copy for your agent" (black, 158 px), "Download .md" (125 px), "Download .json" | Three equal-weight boxes in a row read as heavy. "Download" is said twice. On a phone they wrap to two lines (T31 at 390). Downloads give no sign they worked |
| Thread offer | Divider, then "Part of a thread? Fetch the author's replies to this post. It uses one more X request." and a 32 px "Fetch replies" | Out of date since 0.5.0 (threads are free through FxTwitter). Shown on articles and on posts that aren't replies to anything. Pasting a known thread link gives one post and this line; the hero has no thread option |
| View switcher | Tabs in a 40 px tray, 32 px tabs: "Reading view", "Markdown", "JSON" | A third control style (tray tabs) after two button styles. "Reading view" is a mode name, not a thing |
| Article title | 17 px weight 500 grey, a `<p>` | Not a heading; quieter than the receipt rows above it |
| Article body | Paragraphs at about 13 to 15 px, full card width (about 180 characters a line) | Too small and far too wide for reading. Twice the comfortable measure |
| Article headings | `<p class="articleHeading">` | No outline: no `h2`/`h3`, no ids, nothing for a table of contents or a screen reader |
| Author code blocks | Cream box, body font, with the literal ` ``` ` fence lines shown | Reads as broken. The fences are part of the source Markdown (keep them in the output) but the reader should show code as code: mono, no fence lines, a copy button |
| Images | Full width, no height limit, caption "Image, no alt text · Open" | A tall screenshot fills the screen. The caption repeats on every image |
| "Read more" clamp | Articles clamp at 14 lines, posts at 8 | Cuts an embedded image in half. Expanded, the article card is 14,053 px tall with no way to navigate it |
| Quoted article (A05) | Bordered box with a cream inner box | A box in a box in a card. Fine for a short quote; heavy for a long one |
| Unavailable (E01) | Badge, "Example post", danger alert | Reasonable. The badge sits before the origin, unlike the other states |
| Phone (390) | One column, buttons wrap, cookie banner over the actions on first visit | Wrapping buttons; banner placement |

What "chaotic" comes from, in one line: four different control styles (black button, outlined buttons, a small outlined
button, tray tabs), three dividers, a legend, up to six loud rows, then the content at a smaller size than all of
them, all at 1,100 px.

## Convert and scroll

`submit()` scrolls the result region into view before the result exists. In the founder's run (Chrome, dark) the page
stayed at the hero with the result just below the fold. In a headless run the page jumped to a blank viewport with
the skeleton at the bottom, then landed correctly when the result arrived. Cause not established. Diagnose first.

## Scenarios the design has to hold

Kinds: single short post; long post (P02); post with media (photos, video, GIF); post quoting a post (P05); post
quoting an article (A05); article with cover, headings, lists, code, images (live article, A01); thread of 2 to 5;
thread of 12+ (live thread); thread with a gap (T31); thread search failed (I01); reply to another account.

Statuses: complete, partial, unknown ("Not verified"), unavailable (E01, deleted, protected, rate limited, X error,
with "Try again" when transient), user supplied. Origins: example post, live through FxTwitter, live from X, from a
recording. Other states: loading, live off, budget used, rate limited, server error, bad link (error under the field).

Widths and themes: 1440, 1024, 768, 390, 320; light and dark; reduced motion; keyboard only; screen reader order.

## Direction

- **Two layouts by length.** A short post keeps a compact card. An article, a long post or a thread of more than a few
  posts becomes a document: the page is the reader, with no clamp.
- **Order:** author header with status, then one quiet receipt, then the content. The receipt is a compact list
  (13 to 14 px titles, detail in muted text) or a one-line summary that opens to the detail. Merge rows about the same
  thing. No legend line.
- **One action bar,** sticky at the top of the document once it scrolls: a primary "Copy for your agent", then
  quieter ".md", ".json" (icon plus label, or a split button), and "Copy agent link" (the link-swap URL
  `threadreceipt.com/<handle>/status/<id>`, which any agent fetches as Markdown). Each action confirms. After a copy,
  say where to paste it.
- **Reading column** about 68ch, body at the reading size of the type scale. Article headings become `h2`/`h3` with ids.
  Author code renders in Arc `code-block` (mono, copy, no fence lines in view; the Markdown output keeps them). Images
  get a max height and open full size; the caption shows alt text when there is any and stays quiet when not.
- **Navigation:** Arc Pro `toc-progress` in a sticky aside on wide screens when there are four or more headings; above
  the document or in a sheet on phones. For a long thread, one entry per post.
- **Markdown and JSON** stay available as views of the same result, placed so they don't compete with reading.
- **Threads:** decide whether a pasted link should read the whole thread by default now that it is free, or offer it
  in the hero. Fix or remove the stale "one more X request" line either way.
- **Scroll:** don't move the page on submit; bring the result header into view when it arrives.

## Arc components

- **Pro `toc-progress`: use it.** This article has about 25 headings; keep to two levels.
- **Pro `card-to-article`: prototype it** against a plain full-page document. A compact result card that opens into the
  full article is close to "pull it up as a reader".
- **Free `rich-text-editor`: don't use it, even read-only.** It parses Markdown and HTML, so author text that looks like
  Markdown would become headings and links. That breaks the rule that post text is never rendered as Markdown. It
  also has no images.
- Free components already installed: alert, avatar, badge, button, checkbox, chip-group, code-block (local change:
  no highlighting for text and Markdown), copy-button, empty-state, expandable-text, input, json-viewer,
  segmented-control, skeleton, tabs, text-shimmer, theme-switch.

**Pro licence.** Arc's licence (uiarc.dev/license, updated 2026-11-23) allows Pro source in an open-source end
product on GitHub, provided the project is not a UI kit, each Pro file keeps the Arc Pro notice, and the project says
those files are not covered by its own licence. Before the first Pro file is committed: list it in
`THIRD_PARTY_NOTICES.md`, exclude it from MIT in `LICENSE` and the README, keep the notice in the file, and install it
through the registry with `ARC_PRO_TOKEN` in the environment (never in a file, log or prompt).

## Agents and crawlers

Works now: `/index.md`, `/llms.txt`, `/api/mcp`, and the link swap, which returns `text/markdown` to every client.
`robots.txt` keeps `/*/status/` out of search on purpose (each hit is a live conversion) and lets user-driven agents
(Claude-User, ChatGPT-User, Perplexity-User) in.

To decide: whether a browser opening a link-swap URL gets an HTML reader page (content negotiation on `Accept`, with
`<link rel="alternate" type="text/markdown">`, `noindex`) while agents keep Markdown. Check first which `Accept`
headers agent fetchers send; Claude Code's fetch tool already does badly with link-swap links (`docs/reach-eval.md`).
Whether a result gets a shareable URL. The result view itself needs real headings, landmarks and alt text, so an
agent driving a browser reads it in order.

## Done when

- Screenshots for every scenario above at 1440 and 390, light and dark, in `artifacts/screens/web/`.
- The receipt and the reading column hold to the reading width; no contradicting rows; one control style per job.
- Convert never shows an empty viewport; the result header lands in view when it arrives.
- `pnpm check` and `pnpm e2e` pass, including `test/parity.test.ts`; e2e covers the action bar, the agent link, the
  table of contents jump and the code block copy.
- A fresh design review (gstack `design-review`) with no access to the builder's context, and the founder's approval
  on screenshots before any push.
