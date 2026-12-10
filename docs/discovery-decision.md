# Discovery decision

Date: 2026-12-09. Status: draft for founder review. Evidence: `audit/` (repo audits at pinned SHAs, primary sources,
keyless baseline, website walks). Labels: **doc**, **code** (file at SHA), **measured**.

## Decision

**Build, narrowly, and contribute one fix upstream.** The decision differs by surface:

| Surface | Decision | Condition |
|---|---|---|
| Core library and CLI | Build | None for the local slice. Official-API article support depends on the capped X API test. |
| Agent skill | Build, as a thin wrapper over the CLI | Same as the CLI |
| Free public website | Build locally; going live waits | Founder approves the official API as the source, a daily budget, and deployment |
| x-md | Contribute a fix for the silent thread-outage case | Independent of our build; offered as a small PR |
| MCP server | Defer | Revisit after the CLI contract is stable |

Launch viability is **unresolved** until the X API test shows what the `article` field returns.

## Why there is room for a new tool

1. **The healthy path works, the failure path is not handled.** On 7 public inputs with text, keyless FxTwitter and
   x-md returned near-complete body text for posts, threads and articles (measured word recall against FxTwitter's
   own text, so circular for x-md; structure not measured; `audit/baseline-results.json`). What no tool does is tell the reader, in the output itself, whether what it got is whole.
2. **Every audited tool can present a partial result as whole** (code and measured, `audit/repositories.md`):
   - x-md returns one post with no warning when the thread fetch fails, and shows an article's preview as its body
     when the blocks are missing (code).
   - Jina keyless returned HTTP 200 for a login page and for X's "page doesn't exist" page (measured, 2 of 9).
     daymade's skill check would accept that login page (code plus one keyless response; daymade itself sends a Jina key, untested).
   - heyjello flattens articles and silently turns old threads into one post (code).
   - The best partial attempts are x-reader's four-valued receipt (it reads articles only as Jina text and doesn't
     fetch threads) and mijomajic's block warnings (no overall status, silent thread downgrade).
3. **Free sites depend on an unpublished X interface.** x-md, Xtracticle and most free tools read X through
   FxTwitter, which uses guest tokens and X's internal GraphQL (code, `FxEmbed@0b30afb`). X's Terms of Service
   prohibit access "other than through the currently available, published interfaces" and "distributing products
   or services that enable or encourage violation" (doc, x.com/en/tos, effective 2026-10-09). Applying those clauses
   to FxTwitter and its users is our inference, not a legal finding. The founder chose the
   official API for this project's own code, which no open, structured, honest tool currently offers.

## The three paths compared

| Path | For | Against | Verdict |
|---|---|---|---|
| Contribute to x-md | MIT, active, merges outside PRs; its stated aim matches ours | Its core is FxTwitter, which the founder has ruled out for this project; a status field touches about 15 files plus generated SDK; hosted-first | Contribute the thread-outage fix; don't make x-md the vehicle |
| Thin skill over existing tools | Smallest effort; openaeo shows a skill alone can build reputation | Over Jina it returns login walls as content (one keyless observation). X's official xmcp exposes the API, including the `article` field, but returns raw JSON with no Markdown or status (code). Over x-md it inherits FxTwitter. | Rejected as the core; kept as the distribution shape |
| Contribute to heyjello/x-to-markdown | MIT, same official-API source, about 830 lines | One author, 0 stars, dormant since 2026-09; no tests of fetch or render; a contribution wouldn't reach users or build reputation | Rejected; used as the like-for-like comparator |
| Standalone core | Can make honest coverage the contract; official API plus import keeps it clean | Users need a paid X key (no free tier for new developers, doc); free FxTwitter sites are more convenient | Chosen, narrowly |

## What "better" means and how it is measured

**Primary metric: false-complete rate**, meaning results marked complete that are missing content in scope.
- Measured on a deterministic fixture suite of failure modes: thread outage, mid-thread URL, preview-only article,
  unknown block types, login wall, error page, deleted, protected, truncated long post.
- Both denominators reported: (marked complete and actually incomplete) / (marked complete), and the same over all
  incomplete cases. Coverage is also reported, so "unknown for everything" can't win.
- Target: zero false-completes on required fixtures, with a coverage rate reported alongside.
- Comparators: the like-for-like comparator on the official-API path is heyjello/x-to-markdown (same source, code
  evidence). x-md and mijomajic are compared on the failure modes they share with us (thread gaps, missing article
  blocks), not on login walls or error pages, which the official API doesn't produce. Each comparison is labelled as
  code or measured, never mixed.
- Secondary metrics: structural fidelity against gold Markdown, time to a usable artifact, cost per conversion on
  the official API.

No "10x" claim. A competitor's false-complete rate on fixtures that encode its own code paths shows a difference in
design, not real-world frequency, and will be reported that way.

## Risks

| Risk | Evidence | Mitigation |
|---|---|---|
| The official API may return article text without structure (`plain_text`) | heyjello reads `article.plain_text` (code); OpenAPI types `article` only as `object` (doc) | Capped $2 test. If flat, the output says "structure unavailable from this source" rather than faking headings. |
| Cost and access friction for CLI users | Pay-per-use, no free tier for new developers (doc) | Local import path; clear cost line per conversion; skill explains setup |
| Public site at scale | Pay-per-use is meant for "a limited number of end-users"; beyond that, Enterprise (doc) | Hard daily budget and kill switch; site states when the quota is used up |
| Collecting users' keys on the site | Developer Policy bars requesting developer app information "to you directly" (doc) | The site never accepts keys; bring-your-own-key is CLI-only |
| Site redistribution | Developer Policy limits content shared "via an API" to IDs (doc) | Site serves its own UI only: no public JSON endpoint, no URL swap, no cache (ADR 0004) |
| Status rules can still mislead | Cold review findings 1-3 | Imports capped at unknown, thread tails unknown without the author's n/n marker, articles never complete in v1 (ADR 0002 amendments) |
| Fixtures prove rules, not honesty in the wild | Cold review finding 9 | Live audit set checked by a person, after key and budget approval |
| Benchmarking clause | Agreement III.C "No Monitoring or Measuring" (doc) | Publish evals of our tool on synthetic fixtures, not measurements of X's service |
| Demand is unvalidated | No user interviews yet | Founder's weekly use is the first test; track repeat use after launch |
| Free competitors stay more convenient | Measured site walks | Compete on trust and structure, not price |

## Amendments from the CEO review (2026-12-09)

See `docs/reviews/2026-12-09-ceo-review.md`.

- **D1.** If the X API test shows articles come back as plain text only, articles ship as text with status
  "structure unavailable from this source". Article structure would then be worse than free FxTwitter-based tools;
  the wedge stays honesty and compliance.
- **D2.** Local import in v1 means (a) a saved official-API JSON response and (b) pasted text, which is always
  marked `user_supplied` and can never be `complete`. Saved page HTML is deferred.
- **D3.** Before any site deploy: X display requirements (unmodified text, author name, @handle, permalink), a
  cache TTL under 24 hours with no public gallery, a daily budget, a kill switch and per-IP limits.
- **D4.** X's official MCP (`xdevplatform/xmcp@63d3436`) generates tools from the OpenAPI spec and returns raw JSON,
  with no rendering or status (code). A thin skill over it would still need our core.

## Cold review (2026-12-09)

An independent Opus review (`docs/reviews/2026-12-09-cold-review.md`) found 2 critical and 4 high issues. All were
accepted and fixed in ADRs 0002 to 0004 and the code; evidence labels were corrected in `audit/`.

## Next steps

1. Founder: review this memo, add `X_BEARER_TOKEN` for the $2 test, decide licence, owner, name and Arc Pro use.
2. Founder types `/grill-with-docs` to stress-test this decision and seed the ADRs and glossary.
3. Phase 2: architecture alternatives, ADRs, `/plan-eng-review`.
