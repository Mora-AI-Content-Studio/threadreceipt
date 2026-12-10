# Goal: a finished, honest X-to-Markdown tool, live on a preview and ready to publish

Written 2026-12-10 to the shape in respire-io `docs/HOW-TO-WRITE-GOALS.md`. Revised 2026-12-10 after the first overnight round. Founder decisions behind it: $2 X API
test then a hard $10 total; a private repo in `Mora-AI-Content-Studio`; a Vercel preview deploy only; the name
chosen by research, not guessed.

## The condition (paste after `/goal`)

```
A developer, or their agent in Claude Code, pastes an X post or thread link on the threadreceipt site or runs one command, and in seconds gets Markdown and JSON they would hand to an agent unedited: the author's words exactly, the thread in order, and a plain status that never says complete when anything is missing or unchecked. Built to Dieter Rams' bar: useful, understandable, unobtrusive, honest, thorough to the last detail. It ships as threadreceipt, a private repo in Mora-AI-Content-Studio beside open-ad-audit, with a CLI, a Claude plugin and skill, and a remote MCP endpoint.

Done when all of this is shown in this conversation:
1. Name: done and applied (docs/naming/decision.md); trademark and X-handle checks listed for the founder.
2. Live truth: the capped $2 X API test has run and its summary is printed; fixtures match the real response shapes; a live audit of at least 12 public posts (short, long, quote, thread opener, mid-thread, article, deleted) prints each status and reasons, and a fresh reviewer reading the saved raw responses finds zero false completes.
3. Experience: every state (empty, complete, partial, not verified, unavailable, live result, live error, budget used, rate limited, long text) captured at 1440x900 and 390x844 in light and dark from the local build, and the live result also from the protected preview; axe finds no violations; a fresh design reviewer and the Arc checklist find no P0 or P1, and each flagged issue is fixed and re-captured.
4. Surfaces: the npm pack tarball, installed in a temp folder, converts a real link; a fresh agent given only the skill handles a real link and acts on its status; /api/mcp answers read_post on the preview; site, CLI and MCP return the same JSON for the same link apart from fetch time.
5. Deploy: the protected Vercel preview converts a real link with the token held as a Vercel secret (scripts/enable-live-preview.sh); budget used, rate limit and kill switch each shown working there; a spend report from the X console shows total spend at or under $10.
6. Publish: the private repo has the code pushed and its latest CI run is green.
7. Floor: typecheck, lint, test, eval:offline, build and e2e exit 0; a fresh Opus review of the final diff leaves no critical or high finding open, except ones that need a founder decision and are written in docs/STATUS.md with the decision needed. Thread-assembly findings past the three-repair limit are listed there for a person, not patched.

Or done when either: (a) X_BEARER_TOKEN is still not in .env.local, every clause above that does not need a real X call is shown, and the clauses that do are listed as BLOCKED with the one step the founder must take; or (b) the fourth fix round has run and what remains is written up in docs/STATUS.md with evidence.

Limits: no public repo, no production deploy (deploy only with --target preview), no npm or MCP registry publish, X spend never above $10 in total, keys never printed, logged or committed, no cookies or unofficial X endpoints, no Mora code, keys or data. Builders run no repo-wide checks; one capture pass and one check run per round; heavy commands through machine-lock.
```

## Checklist (updated each round)

| Part | State | Evidence |
|---|---|---|
| 1 Name | done: threadreceipt, ranked first by all three reviewers, applied to package, CLI, site, skill | `docs/naming/` |
| 2 Live truth | BLOCKED: no X app-only token exists. respire-io's `X_CLIENT_ID`/`X_CLIENT_SECRET` are OAuth 2.0 sign-in keys; X refused them for a bearer token (403, "Unable to verify your credentials", 2026-12-10). No X key in any of 41 Vercel projects or local env files. Founder step: copy the Bearer Token (Keys and tokens) into `.env.local`. The test script is rehearsed against a mock (13 calls, est. $0.33) | `audit/scripts/xapi-test.mjs` |
| 3 Experience | synthetic states captured; live mode built (key server-side, per-IP limit, total USD budget, kill switch) with budget-used, rate-limited, live result and live error rendered against a local mock X, axe-clean in light and dark. Not yet: a fresh design review of this round's states, the live result from the preview | `apps/web/lib/live.ts`, `apps/web/test/live.test.ts` |
| 4 Surfaces | npm pack installs and runs in a temp folder; plugin manifests validate; `/api/mcp` (one tool, `read_post`) answers over HTTP on the built app and shares the site's gated path. Plugin install needs `pnpm install && pnpm build` until npm publish. Real-link runs wait for the token | `apps/web/app/api/mcp/route.ts`, `apps/web/test/mcp.test.ts` |
| 5 Deploy | Vercel project `threadreceipt` (root `apps/web`), protected preview with live off; Preview env set (`LIVE_CONVERSION=off`, `LIVE_BUDGET_USD=8`, `LIVE_PER_IP_PER_MIN=5`); `scripts/enable-live-preview.sh` adds the token as a secret and redeploys once it exists. Page and `/api/mcp` checked through `vercel curl` | `threadreceipt-3hzc9cbh8-…vercel.app` |
| 6 Publish | private repo `Mora-AI-Content-Studio/threadreceipt`, main pushed, CI green | GitHub Actions |
| 7 Floor | typecheck, lint, 301 tests, eval 51/51 (0 false complete), build, e2e 82 pass; Opus review: no critical; 1 high open for a founder decision (budget per instance: shared store or not); 3 older thread findings (1 medium false complete on malformed data) listed for a person | `docs/reviews/2026-12-10-trust-boundary-review.md` |

## Order of work (next round)

1. Founder: put the Bearer Token in `.env.local` (auto-recharge off, balance at most $10).
2. `pnpm build`, then the $2 test (`audit/scripts/xapi-test.mjs`); update fixtures to the real shapes.
3. Live audit of 12+ public posts with the CLI; a fresh reviewer checks the raw responses for false completes.
4. `scripts/enable-live-preview.sh`; capture the live result from the preview with `vercel curl` and the protected
   browser path; show budget, rate limit and kill switch there; spend report.
5. Fresh design review of all states; fix round; npm pack with a real link; fresh agent with only the skill.
