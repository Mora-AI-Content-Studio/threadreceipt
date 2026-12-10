# 0001. Official X API and import only

Status: accepted for the local fixture slice, 2026-12-09 (founder decision, round 3)

## Context

Nearly every free X-to-Markdown tool reads X through FxTwitter, which uses guest tokens and X's internal GraphQL
(`audit/repositories.md`). X's Terms prohibit access other than through published interfaces and prohibit
distributing products that enable it (`audit/primary-sources.md` section 3). Generic readers (Jina, Firecrawl) either
return login walls as HTTP 200 (measured) or route X to paid third-party data.

## Decision

- The only network source is the official X API (`api.x.com/2`), called with a bearer token.
- The second source is import: a saved official-API JSON response, or pasted text marked `user_supplied`.
- No adapter for FxTwitter, Jina, Firecrawl, scraping or cookies ships in this repo. The source interface stays
  open, so others can write adapters in their own packages.
- No automatic fallback between sources. A failed fetch is reported, not retried through another route.

## Consequences

- Users of the CLI and skill need their own X developer key and prepaid credits. That's friction compared with free
  tools, and the README must say so up front, with the cost per conversion.
- The public site spends the operator's credits, under a hard daily budget (ADR 0004).
- Article structure depends on what the official `article` field returns, which is not yet verified (capped test
  pending).
