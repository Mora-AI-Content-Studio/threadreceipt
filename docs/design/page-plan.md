# Web page plan (Arc Pro full-page generation, steps 1 and 2)

Date: 2026-12-09. Inputs: the founder's "threadmark" mockup (direction only), the Arc skill files `SKILL`,
`components`, `copy`, `design`, `full-page-generation` and `design-system-generation`, and ADRs 0002 to 0005.

## Design system

There is no brand colour yet, so the design system is Arc's foundation tokens with one built-in accent. No custom
accent is defined, so Arc's own tuned light and dark values and contrast apply.

- Accent: `data-accent="blue"`. Blue isn't one of the status hues (green, amber, red), so the accent never reads as
  a status. It marks only the selected segment, links and keyboard focus.
- Neutrals: Arc's achromatic surfaces. Light and dark via `data-theme`, following the system setting, with
  `theme-switch` to override.
- Shape and density: Arc's balanced radii (control 14, panel 20, surface 24) and the default 44px controls.
- Type: Geist for the one `h1`, Inter for everything else, at weights 400 and 500. Source text in the output uses the
  code-block mono face.
- Status colours mean status only:

| Result status | Badge tone | Alert tone | Label |
|---|---|---|---|
| complete | success | none (no alert) | Complete |
| partial | warning | warning | Partial |
| unknown | neutral, dot | info | Not verified |
| unavailable | danger | danger | Unavailable |
| user_supplied | neutral | info | Pasted text |

`unknown` reads "Not verified" because it is the most common real result and isn't a failure.

The theme is enabled by `<html data-accent="blue">` in the root layout. `apps/web/app/theme.css` holds only what
differs from Arc: the status label mapping above lives in code, not CSS.

## 1. Brief

```
Audience: developers and agent users who have an X link and want it as Markdown or JSON for an agent
Job: paste a post link, get the post (or the author's thread) as Markdown or JSON, and see whether it is whole
Primary action: Convert
Data: an IngestResult from packages/core; in this build, from synthetic recordings only (ADR 0004)
Surface: product page (a single tool page), no marketing sections
```

Assumption, from ADR 0004: this build has no live X access, so it runs on synthetic samples. A pasted real link is
parsed and checked, then the page explains that live conversion is off here and shows the CLI command. Nothing on
the page may look like a live result.

## 2. Plan

### Regions

| Region | Arc item (tier) | Notes |
|---|---|---|
| Header | Plain `header` with the name, a GitHub link (once a repo exists) and `theme-switch` (free) | No `site-header` block: it brings marketing navigation the page doesn't need |
| Title | `h1` "Turn an X post into Markdown your agent can trust" plus one sentence | Mockup's "full source" promise dropped: we can't promise it |
| Input | `input` (free) for the link, `checkbox` (free) "Include the author's thread", `button` (free, primary) "Convert" | One form. Checkbox, not switch: it applies on submit |
| Samples | `chip-group` (free), single choice, "Try a sample" | Five synthetic cases, one per status. Picking one fills the input and converts |
| Result header | `badge` (free) for status, then the author, kind, post count and "Synthetic sample" `badge` (neutral) | The status badge morph is the page's one memorable detail |
| Status reasons | `alert` (free), tone from the table, title is the status sentence, body lists each reason's text | Hidden when complete. Same reason text as the CLI (`REASONS`) |
| Output | `segmented-control` (free): Markdown, JSON. Markdown in `code-block` (free) with copy; JSON in `json-viewer` (free) | Superseded 2026-12-13: tabs Reading view, Markdown, JSON. The Reading view shows source text as escaped plain text (React text nodes), never rendered Markdown, so the original concern holds |
| Actions | `copy-button` (free) "Copy Markdown" or "Copy JSON", `button` (secondary) "Download .md" or ".json" | Copy confirms in place, no toast |
| Use it from your agent | `code-block` (free) with the real CLI command, shown only once the CLI is published | Replaces the mockup's three empty cards |
| Footer | Plain text: what the tool does with data (nothing stored), source licence, "Not affiliated with X" | |

All items are free Arc components, which keeps the public app MIT-only (ADR 0005, still the founder's call). No Pro
item is needed. Pro was used for the planning workflow only.

### States

| Region | Loading | Empty | Error | Success | Limited |
|---|---|---|---|---|---|
| Input | button `loading` while converting | placeholder `https://x.com/user/status/123` | input `error` with the core's `InputError` text (wrong host, not a post) | value kept | |
| Samples | | all unselected | | selected chip | |
| Result | `skeleton` in the result layout | `empty-state` "Paste a link to see its Markdown" with the samples as the action | `alert` danger "Something went wrong on our side" (internal only) | badge, alert, output | **Live off**: `empty-state` "Live conversion is off in this preview", the CLI command and the parsed post ID. **Article link** (`/i/article/`): unavailable result with the core's how-to |
| Status | | | unavailable: danger alert with reasons | complete: green badge, no alert | partial or not verified: alert with every reason |
| Output | | | | Markdown or JSON | long output collapses with `maxLines` (code-block) and pages (json-viewer) |
| Copy | | | "Could not copy" in place | "Copied" in place | |

Phone (390px): one column; the segmented control goes `fullWidth`; actions wrap under the output.

### Data flow

```
form submit ─▶ server action convert(url, thread)   (not a public JSON endpoint; ADR 0004)
                 ├─ parseXUrl ─▶ InputError ─▶ field error
                 ├─ /i/article/ ─▶ ingest() with no source ─▶ unavailable result
                 ├─ URL matches a synthetic sample ─▶ ingest(recordedSource(sample, 'fixture'))
                 └─ otherwise ─▶ { kind: 'live-off', id }
result ─▶ render(result, 'markdown' | 'json') on the server, sent with the result
```

The page renders the core's Markdown and JSON strings as-is. It doesn't build its own, so a parity test can compare
the action's output with the CLI's for every sample.

### Validation

- Every id above was checked with `get_component`; each is free, and each fits its "when to use" (segmented control
  for two views of one result, chip group for a single clearable sample choice, code block for copy-whole source,
  JSON viewer for inspection).
- One primary action (Convert). One memorable detail (the status badge morphing between results).
- Every state cell has a treatment.

### Mockup decisions

Kept: single column, link field with one action, result card with author and kind, Markdown and JSON views,
copy and download, quiet footer.

Changed:
- no eyebrow pill;
- no green "Complete" on a demo: samples carry a "Synthetic sample" badge;
- segmented control instead of tabs;
- scope is a checkbox, not a post, thread or article selector, because the kind is detected;
- no provider-settings form, because the site never takes a key;
- no empty CLI, skill and MCP cards.

## Local changes to installed Arc source

- `components/arc/code-block/code-block.tsx`: `highlight()` returns the text unchanged for `text`, `md` and
  `markdown`. Arc's regex highlighter colours JavaScript keywords in any language, which would colour words inside
  quoted post text. Reapply after reinstalling `code-block`.
- `components/arc/toc-progress/toc-progress.tsx` (Arc Pro, 2026-12-15): a `// @ts-nocheck` line under the Arc Pro
  notice, because the delivered source is written without `noUncheckedIndexedAccess`. Reapply after reinstalling.
- The result page redesign (2026-12-15) is planned in `docs/design/result-reader-plan.md`; it supersedes the Output
  and Actions rows above (views are now a segmented control, actions one sticky bar).
- The Markdown view uses the code block's own copy button; a separate "Copy JSON" button appears only in the JSON
  view, since the JSON tree copies single values.

## References

What each reference contributed (competitor sites walked on 2026-12-09, `audit/web-walks.md`):

- **Gitingest** (code at the pinned SHA, `audit/notes/cluster-c.md`): one input, one action, output with copy and
  download directly below. Taken: the single-column shape and the output-under-input flow. Its URL swap (a public
  JSON endpoint per link) is left out, because ADR 0004 rules out a public endpoint for X content.
- **Repomix** (code): a CLI first, with the site as a front end over the same core. Taken: the site and CLI share
  one conversion function, enforced by the parity test.
- **x-md / mdfromx.com**: fast, and labels each item (`Post 1/11`), but mixes other people's replies into an
  article and shows no status. Taken: per-item labels (our headings). Left out: mixed scopes.
- **Xtracticle**: the best error page of the group (a plain reason plus next steps). Taken: the live-off and
  unavailable states say what happened and what to do. Left out: the upsell.
- **Mobbin** (search "paste a URL and get converted output"): no close match; the results were share-link
  dialogs. One useful pattern (Microsoft Copilot's share dialog): copy confirms in place ("Link copied"), which Arc's
  copy button already does. Higgsfield's "URL to ad" dialog is the counter-example: one field, but a promise ("in
  one click") with no account of what was or wasn't used.

## Accessibility, responsive and motion audit (Arc Pro workflows)

Run as repeatable Playwright checks (`apps/web/e2e/a11y.spec.ts`, axe-core with WCAG 2.2 AA rules) in light and
dark, at 1440, 390 and 320px. Findings and fixes:

| Finding | Rank | Fix |
|---|---|---|
| Light `--text-muted` at about 3.4:1 (checkbox description, footer, inactive segment, code-block language, JSON counts) | serious | `app/theme.css`: `--text-muted: oklch(53% 0 0)` in light (about 5.3:1 on background, 4.9:1 on muted surface). Dark unchanged (about 5.5:1) |
| Controls 32 to 40px tall on touch (chips, segments, input, button) | serious | `app/theme.css`: `--control-height-sm` and `-md` at 44px under `pointer: coarse` (Arc design-system step 5) |
| Icon-only theme switch fixed at 38px | minor | Labelled variant, which follows the control height |

Passing after the fixes: one `h1` and landmarks; every control reachable by Tab with a visible indicator (an outline,
or the field frame for text inputs); no sideways scroll at 320px; results render and change under reduced motion;
status always shown with a text label, not colour alone; the result region sets `aria-busy` while converting and
the status badges sit in a `role="status"` region.

Motion: the page uses only Arc's built-in motion (badge morph, segmented pill, button loading, copy feedback), all
from Arc's motion tokens with reduced-motion branches. Nothing was added, so the motion workflow found nothing to
change.

## Arc checklist result

Sweeps (em dash, uppercase, focus rings, raw colours, weights above 500, gradients, `100vw`) over `app`, our
components and `lib`: no hits. Review lines all pass, with two recorded exceptions:
- one local change to installed Arc source (`code-block` plain text, above);
- the second accent was not checked visually; the page uses the accent only on the selected segment, selected chip,
  checkbox and focus outline, all of which Arc tunes per accent.

## Brand pass (2026-12-10 to 12-11): one page for the tool and the project

The landing page and the tool are one page at `/`. Design rounds, scores and screenshots are in
`threadreceipt-brand/review/` (sheet `index.html`, harness `harness/run.mjs`, rounds `rounds/`).

| Region | Arc items | Notes |
| --- | --- | --- |
| Header | plain links, icon buttons | A page-colour bar floating over the print, so the logo never sits on the picture. GitHub and theme are icon buttons. |
| Hero | input, button, checkbox, chip-group | The Shower (Vallotton, 1894) full bleed via next/image; the tool on a centred sheet. |
| Result | badge, alert, segmented-control, copy-button, json-viewer, skeleton, empty-state | Opens on the first sample, rendered on the server from its fixture. Status cells and the status come first; the frontmatter is folded, and "Copy Markdown" copies the whole file. |
| Statuses | none | One cell per post in the status colours (the Box Office band was removed 2026-12-15: one print per surface). |
| Use it | code-block | `npx threadreceipt`, the Claude Code plugin, and the remote MCP address from `SITE_URL`. |
| What it won't do | none | Three statements on a rule, built like the status key (the Print Fanciers plate was removed 2026-12-15). |
| Footer | `site-footer` (free block, minimal) | |

No Arc Pro or Tailark Pro source is in the repository. Tailark Pro hero blocks were studied as layout references only.

Deviations from Arc rules, kept on purpose: warm neutrals on the cream page (light theme), and display headings in
Valley Sans 700 because the face has no 500. Motion is movement only on result swaps, so text never passes through
partial opacity, and every animation has a reduced-motion branch.

Contrast is checked by the harness on every round; the measured pairs are in `app/theme.css`.
