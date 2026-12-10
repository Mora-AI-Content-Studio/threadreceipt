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
| 2 Live truth | $2 test ran (est. $0.12, all calls answered; `audit/xapi-test.jsonl`, shapes only). It found and fixed: thread search needs start_time (returned 0 without it), next_token can precede an empty page, the live type "reposted". Fixtures T05, T20, T21, P17, A04 match the real shapes. Live audit of 15 public posts (`audit/live-audit.md`); a fresh Opus reviewer read every raw response: 0 false completes; its findings (article code blocks and media, auto-linked words, in-thread hint) fixed and replayed | `audit/` |
| 3 Experience | every state captured light and dark at 1440x900 and 390x844 from the local build (settled), axe clean in both themes; live result captured from the latest protected preview (git-ignored: real post). Fresh design reviews: round 1 two P1, round 2 three P1, round 3 one P1, each fixed and re-captured; round 4: no P0 or P1 (`docs/reviews/2026-12-10-design-and-final-review.md`) | `artifacts/screens/web/` |
| 4 Surfaces | packed tarball converts a real link (exit 0); its JSON equals the preview MCP's apart from fetch time; a fresh agent with only the skill read a real mid-thread link, reported partial and the unproven end, quoted exactly | this conversation |
| 5 Deploy | protected previews (anonymous 302): main https://threadreceipt-6pe7kmii9-justin-ts-projects-447b32f2.vercel.app converts live (token as a Vercel secret via `scripts/enable-live-preview.sh`); kill switch https://threadreceipt-h70ftpfvh-justin-ts-projects-447b32f2.vercel.app, rate limit https://threadreceipt-1c4m5f308-justin-ts-projects-447b32f2.vercel.app, budget used https://threadreceipt-opvyeg6rw-justin-ts-projects-447b32f2.vercel.app each return their message. Spend report from the X console (founder's screenshots, 2026-12-10): the whole account's cost on 2026-12-10, the only day the threadreceipt app has existed, is about $5 (post reads under $2.25 plus user reads), so threadreceipt spend is under the $10 cap; auto-recharge off | this conversation |
| 6 Publish | private repo `Mora-AI-Content-Studio/threadreceipt`, main pushed, CI green | GitHub Actions |
| 7 Floor | typecheck, lint, 325 tests, eval 55/55 (0 false complete), build, e2e 108 pass; Opus final-diff review then Opus re-review of the fixes: no critical or high open; the open high needing a founder decision (shared budget store) and three thread findings for a person are in `docs/STATUS.md`. CI green at 045c14b | `docs/STATUS.md` |

## Order of work (next round)

1. Founder: put the Bearer Token in `.env.local` (auto-recharge off, balance at most $10).
2. `pnpm build`, then the $2 test (`audit/scripts/xapi-test.mjs`); update fixtures to the real shapes.
3. Live audit of 12+ public posts with the CLI; a fresh reviewer checks the raw responses for false completes.
4. `scripts/enable-live-preview.sh`; capture the live result from the preview with `vercel curl` and the protected
   browser path; show budget, rate limit and kill switch there; spend report.
5. Fresh design review of all states; fix round; npm pack with a real link; fresh agent with only the skill.
