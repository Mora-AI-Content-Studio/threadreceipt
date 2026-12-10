# 0004. Credentials and budget

Status: accepted, 2026-12-09

## Context

X's Developer Policy bars asking people to give "you directly" their developer app information, including the
consumer key (`audit/primary-sources.md` section 2). Pay-per-use is for "a limited number of end-users". Stored
content must be kept current and removed within 24 hours of a request.

## Decision

- CLI and skill read `X_BEARER_TOKEN` from the environment only. Never from flags, never written to output, logs or
  errors. Error messages name the variable, never its value.
- The site never accepts a key from a visitor. It uses the operator's key, server-side only, with:
  - a daily credit budget checked before each call; at the cap the site shows a "daily quota used" state and points
    to the CLI. The per-instance counter is a soft limit. The hard ceiling is the X account's prepaid credit balance,
    which can't be overspent. A shared counter is added only if the founder approves going live (eng review A5);
  - per-IP rate limits;
  - a kill switch (environment flag) that turns live conversion off without a deploy;
  - a result cache keyed by post ID with a TTL under 24 hours, no public listing, purged on deletion signals.
- The core never sees a token; it receives an `XSource` adapter.

## Consequences

Going live needs the founder's approval of the budget and of the site's data handling. Until then the site runs
on fixtures and import only.
