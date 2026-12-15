# Result page: plan

Written 2026-12-15, after `docs/design/result-reader-brief.md`. Walked locally (`next dev`, FxTwitter replies replayed
from a capture of the founder's article and the 12-post thread, no X calls) at 1440 and 390, light and dark, in
headless Chrome and in the installed Chrome.

## What the walk confirmed and added

Every row of the brief's table holds on the local build. Added:

- **Thread samples:** pasting a thread sample's link (T31, I01) shows one post. The thread appears only after "Fetch
  replies", so the brief's T31 and I01 screenshots show single posts, not threads.
- **Thread posts:** a thread's posts run together with no separation, and each post gets its own 8-line clamp, so a
  12-post thread shows up to 12 "Read more" buttons.
- **Loading line:** it says "Reading the post from X…", but reads go through FxTwitter first.
- **Thread offer:** "Fetch replies" is offered on every single post, including articles. The `in_thread` hint is set
  only for a post that replies to its own author, so the first post of a thread (the founder's
  `bcherny/status/2017742741636321619`) carries no sign that it is part of one.

## Convert and scroll: what causes it

`submit()` calls `scrollIntoView` on the result region when Convert is pressed, before anything exists to show.
Measured with a scroll trace (scrollY, the region's top and height, and page height on every frame):

- **First conversion:** the page scrolls 692 px down to a 197 px skeleton. The skeleton reaches the top about 650 ms
  after the press, then nothing changes until the result arrives. Nothing scrolls when it does.
- **Second conversion from deep in a long result:** the page collapses from 16,560 px to 2,704 px as the old result
  is replaced by the skeleton. The browser clamps the scroll position, and for a moment the skeleton is above the
  viewport while unrelated sections fill the screen. Then the smooth scroll brings it back.
- **The founder's case (the page stayed at the hero):** not reproduced. Tried in headless and installed Chrome, with
  900 px and 700 px windows, 200 ms and 1,500 ms responses, a wheel tick during the scroll, and "Try an example". The
  likeliest cause is that the one scroll is tied to the press and never repeated, so anything that stops it leaves the
  page where it was. That is unproven.

**Fix (built, then traced again):**

- **At the field:** pressing Convert leaves the page where it is. The button shows it is working, and the region
  keeps the previous result's height, so a second conversion doesn't collapse the page.
- **Inside a result:** pressed from inside a result the reader has scrolled into ("Read the thread" under a
  post), the page jumps at once to the top of the region, where the loading state shows. The jump is instant,
  because a smooth scroll was cut short when the old result gave way.
- **When the result arrives:** a region that starts above the window, or is taller than three quarters of it,
  lands with its header at the top. A short one scrolls only until it is in view (changed after production showed a
  long result left at 59% of a phone screen). A short result often leaves the field visible; a long
  one still lands with its header at the top. The region's heading takes focus.
- **Traces after the fix:**
  - "Read the thread" from the bottom of a post at 390×600: the loading line is in view at 46 ms, and the result
    lands with its top at 20 px.
  - A second conversion after reading deep into the article: the loading line is visible throughout, and the
    615 px result scrolls just into view.

## Decisions

### Does a pasted link read the whole thread by default? (founder's call)

Recommendation: **no, keep one post by default, and offer the thread plainly.**

- **Why not by default:** reading a standalone post as a thread adds a reason to every result: "The thread was put
  together by FxTwitter … posts may be missing" (checked with the CLI on the founder's article). That makes a lone
  post look doubtful.
- **Cost:** when FxTwitter returns no thread, the site falls back to X search, which is metered against the
  $5 monthly cap (up to about $1.67 a conversion).
- **Consistency:** ADR 0002 sets one post as the default scope, and the CLI and plugin keep it.

What changes:

- **Offer:** the stale line becomes "Part of a thread? Read the author's whole thread." with a "Read the thread"
  button. It shows on single posts, not on articles.
- **When the post is part of a thread:** when `in_thread` is set, the line says "This post is part of a thread."
- **Loading line:** "Reading the thread…" or "Reading the post…", without naming X.

**Founder's decision (2026-12-15): keep one post by default and offer the thread.**

### One layout that adapts, or a compact card plus a document mode

Recommendation: **one layout that adapts.** **Founder's decision (2026-12-15): direction A, after seeing both prototypes** (`artifacts/review-2026-12-15/prototypes/`).

- **One reading column:** every result uses the same column, 680 px (a little narrower than the hero panel): header,
  receipt, action bar, then the content.
- **Long content:** an article, a long post or a thread is shown whole, with no clamp. With four or more headings,
  or more than three posts, a contents list sits in the right-hand margin on wide screens and above the content on
  narrow ones.
- **Short posts:** a short post simply ends sooner.

Why not a card that opens into a document (`card-to-article`, prototyped as direction B):

- Arc lists it as not for long articles, text-only items or content that needs its own URL. Most results have no
  image, and its card needs one.
- The open article is a modal outside the page, so its text isn't in the page until opened. Agents and crawlers
  reading the page would see a card, not the post.
- Two modes mean two sets of states for every scenario.

### Where Markdown and JSON live

They stay on the page as other views of the same result, behind a segmented control at the top of the content (Arc:
`segmented-control` for views of the same content, not `tabs`). The labels name the things: "Article" (or "Post",
"Thread"), "Markdown", "JSON". The control sits beside the content, not above the receipt, so it no longer competes
with reading.

### Actions and labels

One action bar under the receipt. It sticks to the top of the window while the result scrolls.

| Action | Control | Label | Confirms |
| --- | --- | --- | --- |
| Copy the Markdown | primary `button` | Copy for your agent | "Copied. Paste it into your agent." beside it |
| Copy the link-swap URL | secondary `button`, small | Copy agent link | "Link copied. Fetching it returns this result as Markdown, so an agent can read it." |
| Save the Markdown file | secondary `button`, small, download icon | .md | the label becomes "Saved" for a moment |
| Save the JSON file | secondary `button`, small, download icon | .json | the label becomes "Saved" for a moment |

"Download" is dropped from the labels: the icon says it, and the accessible names are "Download Markdown file" and
"Download JSON file". "Copy agent link" copies `threadreceipt.com/<handle>/status/<id>`, plus `?thread=1` when the
result is a thread. It shows only when the link swap would answer for that post: always for samples, and for live
posts when `LIVE_LINK_SWAP` is on. A split button was considered and rejected: it would hide the downloads people
already use behind a menu.

### HTML at the link-swap URL

**No.** The link swap stays text for every client: browsers already get it as readable `text/plain`. An HTML reader
page there would be a second designed page (the standing decision is agent text surfaces yes, new designed pages
no). It would also add an `Accept` rule that agents sending browser-like headers could trip.

## The result, top to bottom

1. **Header:** avatar, name and handle, then a meta line (kind, date, origin). The status badge carries the status
   label only ("Partial", "Not verified"), so it no longer repeats a receipt row or lowercases names.
2. **Receipt:** "What your agent gets" as a small heading, then compact rows. Each row has an icon, a title in
   `--text-sm` weight 500, and its detail in muted `--text-sm` on the same line or wrapping under it. Changes:
   - the key line goes (each row keeps its spoken label: Included, Limit, Missing);
   - "9 images or videos" and "Images and video as links, not described" merge into one row;
   - the receipt is held to the reading column.
3. **Action bar** (above).
4. **Content:**
   - **Article:** the title is the region's `h2` at display size, and the article's headings become `h3` with ids.
   - **Thread:** each post starts with an `h3` ("Post 3 of 12") with an id, and posts are separated by a rule.
   - **Text:** 17 px on a 1.65 line height, at most 68 characters a line. The measure is 33 em, because `68ch`
     measured 86 characters a line in Valley Sans; 33 em measures a median of 69.
   - **Code:** the author's code blocks render in Arc `code-block` (mono, copy button), with the fence lines hidden in
     view only. The Markdown and JSON outputs are unchanged.
   - **Images:** at most 28 rem tall, each a link that opens it full size. The caption shows the author's alt text
     when there is any and nothing when there isn't.
   - **Quoted posts:** one bordered box with no inner box. A quoted article shows its opening images and first two
     blocks of text, then "Show the whole article". It cuts at whole blocks, so no image is split.
5. **Contents:** Arc Pro `toc-progress`, with one entry per heading (or per post for a thread).

## States

Loading (skeleton at the previous height), unavailable (badge and alert, with "Try again" when transient), live
off, budget used, rate limited, server error and a bad link keep their current components. They sit in the same
reading column, so every state shares one width.

## Arc

- **Free, installed:** button, badge, avatar, alert, code-block, segmented-control, skeleton, empty-state,
  expandable-text (quoted articles only), json-viewer.
- **Pro:** `toc-progress`, from the source the Arc Pro connection delivers (no `ARC_PRO_TOKEN` in this environment; the founder asked for it to be done through the `arc-pro` skill). The licence steps are done: the notice at the top of each file, `THIRD_PARTY_NOTICES.md`, the exclusion in `LICENSE` and the README. `components.json` now names the `@uiarc-pro` registry, so a later reinstall goes through it with the token in the environment.
- **Rejected:**
  - `card-to-article`: see above.
  - `split-button`: it hides the downloads.
  - `tabs` for the views: Arc names `segmented-control` for views of the same content.
  - `rich-text-editor`: it parses Markdown.

## Round 2: the result on the page (founder's critique, 2026-12-15)

The founder liked the result but asked whether it looks wrong next to the wider page. Measured on production, light,
after "Try an example":

| Width | Hero panel | Result card | Note under it | Section headings |
| --- | --- | --- | --- | --- |
| 1440 | 360 to 1080 | 380 to 1060 | starts at 150 | start at 150 |
| 1280 | 280 to 1000 | 300 to 980 | starts at 70 | start at 70 |
| 1024 | 152 to 872 | 172 to 852 | starts at 20 | start at 20 |
| 390 | 16 to 374 | 16 to 374 | 16 to 374 | 16 to 374 |

- **Near miss:** the card is 40 px narrower than the panel, so its edges sit 20 px inside the panel's.
- **Corners:** the card has 20 px corners and the panel 8 px (the page's woodcut radius). The page's other sheets all
  use 8 px.
- **Orphaned note:** "Free on this site…" starts at the page's left edge, 230 px left of the card it describes.
- **Off-centre with contents:** with the contents list, the grid's side columns are unequal (1fr and 1.6fr), which
  pulls the card off the panel's centre line.
- **Box Office print:** not a defect. It lazy-loads and arrives when scrolled to (checked: loaded, 1140 px wide);
  the full-page screenshot captured it before it loaded.

Plan:

1. **One tool column.** The result card takes the panel's width (720 px), so the panel and the card share both
   edges. The reading measure stays at 33 em inside it.
2. **One corner.** The result sheet uses the page's woodcut radius (8 px). The quote box and the contents
   disclosure inside it drop to a radius no larger than the card's.
3. **Centred with contents.** The grid becomes `minmax(240px, 1fr) 720px minmax(240px, 1fr)`, so the card stays on
   the centre line and the contents sit in the right margin. The margin list needs at least 720 + 2 × 240 plus gaps
   and page padding, about 1,320 px; below that it folds above the text, as on phones.
4. **The note joins the tool.** The note is centred to the same 720 px column, with its text inset to the card's
   content edge, so it reads as the tool's footnote.
5. **The seam.** A hairline across the content column at the top of "What the status means" marks where the tool
   ends and the page about it begins, with the existing 96 px of space above it.
