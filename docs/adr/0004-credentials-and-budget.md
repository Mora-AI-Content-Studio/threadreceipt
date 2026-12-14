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

## Amendment (2026-12-11): a shared monthly budget for production

Founder decision: real links on the public production site, with a $5 monthly cap, using the current token.
An in-memory budget can't hold on Vercel, where each cold start or extra instance begins at zero, so the site now
keeps spend in one Upstash Redis counter (Vercel Marketplace, free plan, resource `threadreceipt-budget`, connected
to Production and Preview through `KV_REST_API_URL` and `KV_REST_API_TOKEN`).

- Two counters, the calendar month and the day (UTC), `threadreceipt:spend:YYYY-MM` and `threadreceipt:spend:YYYY-MM-DD`,
  in integer micro-dollars of committed spend (spent plus reserved). Production and Preview draw on the same counters.
- Each X call reserves its worst case on both with one atomic script (check every key, then add to every key), then
  settles both by the difference to the billed cost. A failed settle leaves the worst case counted.
- `LIVE_MONTHLY_BUDGET_USD` is the monthly cap ($5) and `LIVE_DAILY_BUDGET_USD` the daily one ($2, so one visitor
  can't spend the month in minutes; draining it takes at least three days). A monthly cap over $50 is taken for a
  typo and refuses everything. `LIVE_BUDGET_USD` keeps its old meaning (a per-process total) for local development
  and tests only.
- Fail closed: any store error, timeout or unexpected reply refuses the call, and the visitor sees an error rather
  than "budget used". On Vercel without the store, or with caps that can't hold one conversion, live is off and the
  page says so.
- Per-IP limits stay in memory. They limit a burst, and no visitor address is written to the store.
- Checked against the real store on 2026-12-11 with no X calls: 12 parallel reserves against a cap that fits 3 let
  exactly 3 through, a second client saw the same counter, and a wrong token was refused.
- The counters cover the site only. The Claude plugin, the CLI and maintenance checks use the same X account and are
  billed outside them (`audit/spend-ledger.jsonl`, `pnpm spend`). After a key rotation the new token goes in
  Production, Preview and the plugin setting.
- Reviewed in a fresh Opus context before switch-on: no must-fix; the daily cap, the honest store-down state and the
  typo guard came from that review. The Lua scripts are tested on a real Redis where `redis-server` is installed.
- The X account's prepaid balance with auto-recharge off is still the outer ceiling.

## Amendment (2026-12-13): the per-conversion request limit

The "at most 3 requests" cap in the decision above predates thread support. The core's limits now live in
`packages/core/src/limits.ts`: a single post is one request, and a thread is at most `MAX_THREAD_REQUESTS` (8 today:
the linked post, its root, up to `MAX_PARENT_LOOKUPS` parent lookups and up to `MAX_SEARCH_PAGES` search pages). The
CLI help and the reason text read these values. The site's gate still prices only the first three calls up front
(`CONVERSION_WORST_USD`, $1.665 at its page size of 25); every later call is reserved on its own before it is sent, so
a conversion can't spend past the budget.

