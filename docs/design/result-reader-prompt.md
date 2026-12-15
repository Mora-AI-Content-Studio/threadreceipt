# Starting prompt: result page redesign

Paste everything below the line into a new Claude Code session (Opus 5.5) opened in this repository.

---

<context>
You're redesigning the result part of threadreceipt.com: everything that appears under the hero after someone
pastes an X link and presses Convert. threadreceipt turns an X post, thread or article into Markdown and JSON for an
agent, with a status that says what is missing. The site is one Next.js page (`apps/web`) built on Arc components,
and it is live in production; a push to `main` deploys it.

The founder ran a real article through it and found the result hard to read and messy. In their words: the receipt
bullets ("Article text", "9 images") are "really big and look weird"; the top of the card, the article name, the
Reading view / Markdown / JSON switcher and the buttons together feel "so chaotic"; the buttons are "massive";
"Download .md" and "Download .json" probably don't need to say Download; "Copy for your agent" is the part they like.
They want the article to feel like a document or a reader, not a long clipped card with "Read more"; embedded blocks
look poor; Convert should bring the result into view; the page should stay fully readable by agents and crawlers.
They want Arc Pro used where it fits, and every kind of result considered, not only articles.

A review session already measured and photographed the live page. Its findings are your starting point; verify them
rather than assume them.
</context>

<read_first>
Read these before proposing anything, in this order:

1. `docs/design/result-reader-brief.md`: the critique, a table of the card from top to bottom with measured sizes,
   the scenario list, the proposed direction, the Arc component decisions and the Pro licence steps.
2. `artifacts/review-2026-12-15/`: screenshots of nine results, light, dark and phone. Look at all of them.
3. `CLAUDE.md` and `docs/agents/domain.md`: repo rules and terms.
4. `docs/design/page-plan.md` and `apps/web/app/theme.css`: the design system as built (tokens, type, contrast pairs,
   deviations kept on purpose).
5. `apps/web/components/converter.tsx` (`ResultView`, `Reader`, `Blocks`, `MediaView`, `CopyMain`),
   `apps/web/components/converter.module.css` and `apps/web/lib/receipt.ts`.
6. `docs/adr/0002` (status rules), `0004` (live calls and budget), `0008` (analytics and consent), `0011` (threads
   through FxTwitter).
7. The Arc skill through the Arc MCP (`get_skill`: SKILL, then design, components, composition, motion, accessibility,
   responsive, checklist), and `get_component` for every component you plan to use. Read `whenToUse` and
   `whenNotToUse` before choosing.
</read_first>

<design_system>
Use what exists; don't invent tokens.

- Arc foundation tokens (`components/arc/foundation.css`), overridden only in `app/theme.css`. The page uses Arc's
  compact scale: text xs 12, sm 13, base 15, lg 17, xl 20 px; controls 32, 40, 44 px; radii control 14, panel 20,
  surface 24. Under a coarse pointer controls go to 44 px. `data-arc-density="comfortable"` is the larger scale; don't
  mix the two. Some result text has no size set and falls back to the browser's 16 px (the receipt row titles do),
  which is part of why they look big.
- Colour: light is a cream page `#fffaea` with white sheets, black ink, warm greys; dark is black with `#161616`
  surfaces and a yellow accent `#f2e54b`. The accent is ink in light and yellow in dark. Green means complete and is
  never an accent. Status colours mean status only.
- Type: Valley Sans for everything, weights 400 and 500 (display headings 700, because the face has no 500).
  Sentence case, no eyebrow labels, no em dashes, no decorative gradients.
- Motion from `components/arc/lib/motion-tokens.ts`, each with a reduced-motion branch. Text never passes through
  partial opacity on result swaps.
</design_system>

<rules>
These come from the product's promises and are not open to redesign:

- Post text is shown exactly as the author wrote it, as React text, never parsed or rendered as Markdown or HTML.
  Presentation around it (columns, headings from the core's heading blocks, a code block for the core's markdown
  blocks with the fence lines hidden in view) is fine; changing or adding words is not. The Markdown and JSON outputs
  are the core's `render()` strings, unchanged.
- Nothing is ever filled in for missing source text. A doubtful case shows as partial or not verified, never complete.
- The site and the CLI must return the same items and text (`apps/web/test/parity.test.ts`).
- Arc Pro: allowed in this public repo under Arc's licence, with the steps in the brief done before the first Pro file
  is committed. Never write the Arc token to a file, log or prompt.
- Shared checkout: commit with `git commit -- <paths>`. Heavy commands go through `~/.claude/bin/machine-lock`.
  Run e2e with an `E2E_PORT` other than the default if another session may be running it.
- Don't push, deploy or call a paid provider without the founder's yes. Live FxTwitter reads are free; the X API is not.
- At most three repair attempts per problem, then record the blocker in `docs/STATUS.md` and move on.
</rules>

<task>
Work in this order, and check in with the advisor once you're oriented and before you call the work done.

1. **Confirm the critique.** Run the site locally (`pnpm --filter web dev` or a production build) and walk every
   scenario in the brief at 1440 and 390, light and dark. Add anything the brief missed. Diagnose the Convert scroll
   problem and say what causes it.
2. **Decide the open product questions** and write each with your recommendation and reason in a short plan
   (`docs/design/result-reader-plan.md`): whether a pasted thread link reads the whole thread by default now that
   threads are free; one layout that adapts versus a compact card plus a document mode; where Markdown and JSON live;
   the action set and labels (including "Copy agent link"); whether browsers get an HTML page at the link-swap URL.
   Ask the founder only about choices that change the product's promises or cost; decide the rest yourself.
3. **Prototype two directions** for the article case and one short post, using real components: for example a
   full-page document with `toc-progress`, and a compact card that opens into the article with `card-to-article`.
   Screenshot both and show them to the founder before building one fully.
4. **Build the chosen direction** across every scenario. Fix the known defects on the way: the lowercased status
   pill, the duplicate image rows, the stale "one more X request" thread line, the inverted heading sizes, the
   full-width text, the raw code fences, unbounded image heights, the clamp that cuts images, the cookie banner over
   the actions on phones.
5. **Keep it agent-readable.** Real `h2`/`h3` with ids, landmarks, alt text, logical reading order, and no change to
   `/index.md`, `/llms.txt`, `/api/mcp` or the link swap unless the plan says so.
6. **Verify.** `pnpm check`, then `pnpm e2e` with tests for the action bar, the agent link, the contents jump and the
   code block copy; axe in light and dark; screenshots for every scenario into `artifacts/screens/web/`. Then get a
   fresh design review from a subagent that hasn't seen your reasoning (gstack `design-review`), fix what it finds,
   and update `docs/STATUS.md`.
</task>

<done_when>
- Every scenario in the brief renders well at 1440 and 390, light and dark, with screenshots to prove it.
- The receipt is quieter than the content; reading text holds to about 68 characters; one control style per job.
- Convert never leaves an empty screen, and the result header comes into view when it arrives.
- `pnpm check` and `pnpm e2e` pass; the fresh review's findings are fixed or answered.
- The work is committed but not pushed, and the founder has the screenshots to approve.
</done_when>

<style_of_work>
Say what you're about to do in a line before each long step. When you find something in the code that contradicts
the brief, trust the code and say so. Prefer existing Arc components over hand-built ones, and say why when you
reject one. Keep copy plain, short and in sentence case, with no hype.
</style_of_work>
