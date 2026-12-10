# 0004. Credentials and budget

Status: accepted for the local fixture slice, 2026-12-09; amended after the cold review

## Context

X's Developer Policy bars asking people to give "you directly" their developer app information, including the
consumer key (`audit/primary-sources.md` section 2). Pay-per-use is for "a limited number of end-users". Stored
content must be kept current and removed within 24 hours of a request.

## Decision

- CLI and skill read `X_BEARER_TOKEN` from the environment only. Never from flags, never written to output, logs or
  errors. Error messages name the variable, never its value.
- The site never accepts a key from a visitor. It uses the operator's key, server-side only, with:
  - a daily credit budget checked before each call; at the cap the site shows a "daily quota used" state and points
    to the CLI. The per-instance counter is a soft limit. The hard ceiling is the X account's prepaid credit balance
    with auto-recharge off and a console spending limit (cold review finding 5). A shared counter is added only if the founder approves going live (eng review A5);
  - per-IP rate limits;
  - a kill switch (environment flag) that turns live conversion off without a deploy;
  - no server-side cache of post content in v1; every display re-fetches, which keeps X's freshness and 24-hour
    removal duties simple;
  - before going live: auto-recharge off and a spending limit set in the X developer console;
  - a per-conversion cap enforced by the core: at most 3 requests (post lookup, root lookup, one search page of up to
    100 posts), so one conversion reads at most about 102 posts plus their authors.
- The site serves rendered pages to its own UI only. There is no documented JSON endpoint and no URL swap; X's
  Developer Policy limits content shared "via an API" to IDs. The JSON view is a download for the visitor.
- The site doesn't accept imports; imported files can't be shown as X content.
- Display: author name, @handle and avatar, and the timestamp linked to the permalink, per X's display requirements.
  Markdown and JSON exports keep source text unmodified apart from blockquote formatting.
- The core never sees a token; it receives an `XSource` adapter.

## Consequences

Going live needs the founder's approval of the budget and of the site's data handling. Until then the site runs
on fixtures only.

## Amendment (2026-12-10): the site's live mode

Founder decision: a hard $10 total for X spend, the $2 test included. The site converts real links only when
`LIVE_CONVERSION=on`, `X_BEARER_TOKEN` is set and `LIVE_BUDGET_USD` leaves room (`apps/web/lib/live.ts`). Each call
reserves its worst-case cost (`worstCaseUsd`, the same model as the audit script) before it starts and is settled at
the billed cost, or at the worst case if it fails. The site's thread search uses a 25-post page, so one conversion
costs at most about $1.67 (worst case: each result can bring two referenced posts and their authors). The budget is held in server memory, so it limits a burst on one instance but is not the
ceiling: the ceiling is the X account's prepaid balance with auto-recharge off, kept at or under what remains of $10.
