# Status

## Current gate: 2, local core slice done; web slice next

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
  interface stays open.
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

## Next action

Phase 3: Arc design system (`get_skill`, `/arc-pro` design-system generation, references, component inventory),
then the full-page plan, then `apps/web` (fixture-only demo with a visible "Synthetic sample" label), a parity test
(core, CLI, route), e2e and screenshots. In parallel, when the founder adds `X_BEARER_TOKEN`: run
`audit/scripts/xapi-test.mjs` (cap $2).

Waiting on the founder: `X_BEARER_TOKEN` for the $2 test; whether to draft the x-md upstream PR; repo owner,
licence, name ("threadmark" is taken), Arc Pro in the public app.
