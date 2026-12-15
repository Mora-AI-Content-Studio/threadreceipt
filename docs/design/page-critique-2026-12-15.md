# The whole page: critique and decision

Written 2026-12-15, after the result card was aligned with the hero panel. The founder asked for an in-depth critique
of the whole page through three designers' eyes, a decision, and a local preview before anything is pushed.

Measured on production at 1440 px, light:

| Part | Left to right (px) | Width |
| --- | --- | --- |
| Header bar | 150 to 1290 | 1,140 |
| Hero panel (field) | 360 to 1080 | 720 |
| Result card, note | 360 to 1080 | 720 |
| "What the status means" heading, intro, status row | 150 to 1290 | 1,140 |
| Box Office print | 150 to 1290 | 1,140 by 300 tall |
| "Use it from your agent": heading, tabs, code block | 150 to 1290 | 1,140 |
| "What it won't do": print and list | 150 to 1290 | 1,140 |
| Credits, footer | 150 to 1290 | 1,140 |

The page has two widths that don't relate: a centred 720 px tool, and a 1,140 px page whose text starts 210 px to its
left. Every section's heading sits on the wide edge, so the eye runs down the centre through the tool, then jumps
left. That is what the founder saw.

## The three lenses

### Dieter Rams

**His language.** Ten principles. Good design:

1. is innovative;
2. makes a product useful;
3. is aesthetic;
4. makes a product understandable;
5. is unobtrusive;
6. is honest;
7. is long-lasting;
8. is thorough down to the last detail;
9. is environmentally friendly;
10. is as little design as possible ("less, but better").

The form comes from an order the user can feel without being told: one grid, one alignment, nothing that isn't
needed. He built Braun products on a strict axis, with every element placed against it. This project already holds
itself to his bar (`docs/GOAL.md`: "useful, understandable, honest, thorough to the last detail").

**Critique.**

- **Thorough (principle 8): two systems, not one.** A Braun face has one axis. This page has two: the tool on a
  centred 720 px axis, and the sections on a 1,140 px left edge. Neither is wrong; having both, unrelated, is.
  The header bar's 1,140 px width over a 720 px panel is the first sign of it.
- **As little design as possible (10): three prints.** The brand's imagery rule says "one print per surface"
  (`threadreceipt-brand/brand.json`). The page carries three: The Shower (hero), Box Office (a 300 px band between
  "What the status means" and "Use it"), and Print Fanciers ("What it won't do"). The Shower earns its place: it is
  the hero. Print Fanciers sits beside the list it frames. The Box Office band carries no information and separates
  nothing that needs separating. Rams would ask what it is for. It stays only because it is one of three paid-for
  images of the brand world. That is a decoration argument, and he would not accept it.
- **Useful (2): an install box sized for nothing.** The "Use it from your agent" code block is 1,140 px wide for two
  lines of about 50 characters, so 60% of the box is empty. Form follows content: a short command wants a short box.
- **Understandable (4): the status key reads as a legend.** The four cells and their meaning are good (the brand's
  status cell, used exactly as its rule says). The row is the best-designed thing below the fold.
- **Honest (6): the note and "What it won't do".** "Free on this site … Not affiliated with X" and the three
  refusals are what Rams means by honest: no claim the product can't keep. Keep both.
- **Unobtrusive (5): the result is now right.** The card is quiet, the receipt is small, and the content leads.

### Steve Jobs

**His language.** Focus means saying no to a hundred good ideas. Design is how it works, not how it looks. The
whole experience, end to end, including the parts no one sees (the back of the fence). Start from the customer's
experience and work back to the technology. Simplicity is the result of a lot of work, not a starting point. One
hero; nothing competes with it.

**Critique.**

- **One thing, done.** The page's job is: paste a link, get Markdown your agent can trust. Above the fold that is
  exactly what it does. One field, one button. That is right, and he would protect it.
- **The hero says it twice.** The headline, then a four-line paragraph that explains the receipt and the
  injection defence. He would cut it to one sentence: the headline says what, the sentence says why you'd trust
  it. The rest belongs in "What the status means".
- **The demo is the product.** After "Try an example" the result is the best advertisement the site has. Everything
  after it (statuses, install, refusals) should read as one continuation of that result, on the same line. Right
  now it reads as a second website that starts at the left edge.
- **Say no to the band.** Same conclusion as Rams, from the other side: it delays the second most important action
  on the page, installing it for your agent.
- **The back of the fence.** The hero panel's corners are 8 px and the result card's are 20 px. No visitor will name
  it, but they will feel two hands at work. (Kept out of this change; see "Not now".)

### Rauno Freiberg (premium web interfaces)

**His language.** A web-interface craftsman (design engineer at Vercel), known for his writing on the invisible
details of interaction design. Interfaces feel premium when alignment, rhythm and motion are exact, and when
nothing needs explaining. Text sits on a reading measure. Wide media breaks out of that measure on purpose. Every
edge lines up with another edge, and motion follows the hand.

**Critique.**

- **One reading column, with breakouts.** The premium pattern for a page like this is editorial:
  - all reading text (headings, intros, notes, install steps) on one centred measure;
  - wide things (images, the status grid, panels with pictures) break out to a wider frame, centred on the same
    line.
  The eye then has one left edge for reading and one centre line for everything. The page has the measure (720 px)
  and the frame (1,140 px) already; they are just not on the same axis.
- **Rhythm.** Sections are 96 px apart, but the gap after the result card is 32 px to the note, then 96 px to the
  next heading. With the text on one edge, the 96 px reads as a section break, and no rule or band is needed.
- **Edges inside the tool are now right.** The card shares the panel's edges, and the note's text sits on the
  card's content edge. Keep that discipline everywhere.
- **The install block.** At 720 px it would hold its two lines with room to spare and line up with the text above
  it.

## Where they agree

1. **One axis.** All three land on the same structural fix: every piece of reading text on the 720 px column, and
   wide elements on the 1,140 px frame, both centred on one line.
2. **Less.** The Box Office band carries nothing (Rams: as little design as possible; Jobs: focus).
3. **Keep the honest parts.** The note, the status key and "What it won't do" stay.
4. **The hero copy is long.** Jobs would cut the lede to one sentence. That is a copy change; it is proposed here
   and not made without the founder's word.

## Decision (rejected by the founder, 2026-12-15)

**Rejected.** Built on localhost and shown to the founder, who rejected it: it read as too small, and every section
had two left edges, because the heading sat on the 720 px column while the status row, print panel, credits and
footer started 280 px to its left. My review was the failure: I judged my own full-page screenshots as thumbnails,
and no independent reviewer looked before the founder did. The next round, below, widens the tool to the page
instead of narrowing the page to the tool.

What was proposed:

Build now, on localhost, for the founder to see before any push:

1. **The reading column.** Section headings and intro paragraphs (`.section > h2`, `.sub`) sit on the centred 720 px
   column, the same as the hero panel and the result card.
2. **Breakouts.** The status row, the "What it won't do" panel and the footer stay on the 1,140 px frame, centred on
   the same line.
3. **Install.** The "Use it from your agent" tabs, code block and notes move onto the 720 px column with its
   heading.
4. **The Box Office band goes.** The brand rule (one print per surface) and both reviewers agree. The print stays
   in the repository and can return as the hero of another page.
5. **Credits.** The prints credit line names two prints, not three.

Not now (each needs the founder's word):

- shortening the hero paragraph to one sentence (copy);
- matching the result card's corners to the hero panel's (8 px);
- whether the header bar should narrow to 720 px. Recommended no: it frames the page like the wide elements do.

## Round 3: one page column, the receipt rail, statuses in the brand's cells (2026-12-15)

**Layout.** Instead of narrowing the page to the tool, the result widens to the page column. Below the hero, every
block shares the header bar's left and right edges: the result card, the note, each section heading, the status row,
the Box Office print, the install block and the footer. A script measures the left edge of every block and passes
only if there is one (1512, 1280, 1024 and 900 px; on phones the floating header pill is inset by design).

**The result.** Text on the left at 19 px, about 70 characters a line, with one right edge shared by text, quotes,
images and the thread row. A rail on the right holds the status, the receipt and an article's contents, and follows
the reader.

**The receipt.** The founder found six icon rows with sentences "chaotic". Now there are two groups, with titles
only: "Included", then "Check before quoting" (missing first, then limits). There is one mark per group, and colour
appears once per group. One "Show details" control shows every explanation. The explanations stay in the page text,
so agents read the same text as before.

**Statuses, in the brand's own system.** The result used a generic rounded pill, and Unavailable was red.
`threadreceipt-brand/brand.json` defines the status colours as forest complete, cobalt partial, graphite not
verified and ink unavailable. It also defines the status cell: one square per post, dashed when missing. The result
now draws the same cells as the key under "What the status means", from one shared component
(`components/status-cells.tsx`), followed by the status word in its colour and the cells in words ("1 post", "2 of 3
posts, 1 missing", "3 posts, maybe more", "No posts"). Unavailable is ink with a dashed cell, never red.

**"Read the thread".** On an example post with no thread behind it, the button re-ran the conversion and returned the
same post, which read as a page refresh. The result now says whether a thread can be read (`threadable`): always for
a live link, and for an example only when it has a thread recording. A thread result lands with its header at the
top of the window.

**Review loop.** A blind reviewer, given only full-size frames at the founder's viewport (1512 by 827), scored the
rounds 6, then 7, then 8 ("ship"). The pass bar was: what the agent got and what is missing can be told in about
three seconds, the rail uses at most two text weights, and the reviewer scores 8 or more.

## Round 4: the page as one system (2026-12-15)

The founder rejected the install section ("a million different styles"), although a reviewer had scored it 8/10. That
reviewer judged pieces one at a time. A fresh reviewer was briefed with the founder's objection and given full-page
captures after interaction ("Try an example", "Show details", light, dark and phone). It scored the page 5, then 6,
then 8 ("ship").

Changes:
- **One print per surface** (the brand's imagery rule). The Box Office band and the Print Fanciers plate are gone.
  The Shower stays in the hero. "What it won't do" is three statements on a rule, built like the status key.
- **One corner.** The result and install cards take the page's 8 px woodcut radius, which the page's stylesheet
  already names as the radius "for every sheet, bar and plate".
- **One surface type below the hero:** cream page, tan-outlined white cards, open sections on rules.
- **Install as one card**, which the founder asked for, laid out like a settings page in two rows on one pair of
  columns. Row one holds the prompt for any coding agent; row two holds the way in by hand (tabs above numbered
  steps). Every value to copy uses one field style, with a "Copy" button that names what it copies for screen
  readers.
- **Status colour lives in the cells only.** The status word is ink and bold, as the key names it.
- **Phones:** the actions come straight after the author line, before the receipt.
- **One caption style** for the note under the result and the print credit.

The three prints stay in the repository. Box Office is still the social share image and the README banner.
