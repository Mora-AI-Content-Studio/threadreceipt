# Status

## Current gate: 2, architecture (Gate 1 decision drafted, awaiting founder review)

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
  founder approval for deploy, hosting cost and the keyless provider it depends on. Remote MCP is deferred.
- Bring your own key: the CLI and skill read the user's keys from environment variables only. The public site never
  holds keys.
- Test inputs: public X URLs found through web search, with no login and no cookies. Only metrics and hashes are
  stored.
- `/plan-eng-review` runs at the start of Phase 2, against an evidence-backed architecture.

## Next action

Phase 2: architecture alternatives (`audit/architecture-comparison.md` part 2), ADRs in `docs/adr/`, then
`/plan-eng-review`. In parallel, when the founder adds `X_BEARER_TOKEN`: run `audit/scripts/xapi-test.mjs` (cap $2).
