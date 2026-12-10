# Goal: a finished, honest X-to-Markdown tool, live on a preview and ready to publish

Written 2026-12-10 to the shape in respire-io `docs/HOW-TO-WRITE-GOALS.md`. Founder decisions behind it: $2 X API
test then a hard $10 total; a private repo in `Mora-AI-Content-Studio`; a Vercel preview deploy only; the name
chosen by research, not guessed.

## The condition (paste after `/goal`)

```
A developer, or their agent in Claude Code, pastes an X post or thread link on the preview site or runs one command, and in seconds gets Markdown and JSON they would hand to an agent unedited: the author's words exactly, the thread in order, and a plain status that never says complete when anything is missing or unchecked. Built to Dieter Rams' bar: useful, understandable, unobtrusive, honest, thorough to the last detail. It ships under a name people remember, as a private repo in the Mora-AI-Content-Studio org beside open-ad-audit, with CLI, Claude plugin and skill, and a remote MCP endpoint like Mora's.

Done when all of this is shown in this conversation:
1. Name: at least 8 competitor names and 12 candidates compared; npm, GitHub and .com/.dev availability printed for the shortlist; three fresh reviewers who did not build it rank the shortlist on memorability, honesty of the claim and searchability; the winner is applied across package, CLI, site, skill, plugin and docs.
2. Live truth: the capped $2 X API test has run and its JSONL summary is printed; fixtures are updated to the real response shapes; a live audit of at least 12 public posts (short, long, quote, thread opener, mid-thread, article, deleted) prints each status and reasons, and a fresh reviewer, reading the saved raw responses, finds zero false completes.
3. Experience: every state of the preview site (empty, loading, complete, partial, not verified, unavailable, live error, budget used, long text) captured at 1440x900 and 390x844 in light and dark; a fresh design reviewer and the Arc checklist find no P0 or P1; each flagged issue is fixed and re-captured.
4. Surfaces: `npm pack` tarball installed in a temp folder converts a real link; a fresh agent with only the skill installed handles a real link and acts correctly on its status; the remote MCP endpoint answers one read tool from an MCP client; site, CLI and MCP return the same JSON for the same link.
5. Deploy: the Vercel preview URL is printed and converts a real link with the key held server-side; the total spend budget, per-IP limit and kill switch are each shown working; a spend report shows total X spend at or under $10.
6. Publish: the private repo exists in Mora-AI-Content-Studio with the code pushed, and its CI run is green.
7. Floor: typecheck, lint, test, eval:offline, build and e2e print exit 0; a fresh Opus security review of the final diff leaves no high or critical finding open.

Or done when the fourth fix round has run and what remains is written up in docs/STATUS.md with evidence. If X_BEARER_TOKEN is missing, parts 2 and 5 are reported BLOCKED with the reason and the rest continues.

Limits: no public repo, no production deploy, no npm or MCP registry publish, X spend never above $10 in total, keys never printed, logged or committed, no cookies or unofficial X endpoints, no Mora code, keys or data. Builders run no repo-wide checks; one capture pass and one check run per round; heavy commands through machine-lock.
```

## Checklist (updated each round)

| Part | State | Evidence |
|---|---|---|
| 1 Name | done: threadreceipt, ranked first by all three reviewers, applied to package, CLI, site, skill | `docs/naming/` |
| 2 Live truth | BLOCKED: `X_BEARER_TOKEN` not in `.env.local` | |
| 3 Experience | synthetic states captured; live mode built (key server-side, per-IP limit, total USD budget, kill switch) with budget-used, rate-limited, live result and live error rendered against a local mock X, axe-clean in light and dark | `apps/web/lib/live.ts`, `apps/web/test/live.test.ts` |
| 4 Surfaces | npm pack installs and runs in a temp folder; plugin manifests validate; `/api/mcp` (one tool, `read_post`) answers over HTTP on the built app and shares the site's gated path. Real-link runs wait for the token | `apps/web/app/api/mcp/route.ts`, `apps/web/test/mcp.test.ts` |
| 5 Deploy | preview deployed with live off, behind Vercel deployment protection; page and `/api/mcp` checked through `vercel curl`. Live conversion waits for the token | `threadreceipt-3hzc9cbh8-…vercel.app` |
| 6 Publish | private repo `Mora-AI-Content-Studio/threadreceipt`, main pushed, CI green | GitHub Actions run 48497274186 |
| 7 Floor | typecheck, lint, 299 tests, eval 51/51 (0 false complete), build, e2e 66 pass; Opus trust-boundary review: no critical, 1 high open (budget per instance, founder) | `docs/reviews/2026-12-10-trust-boundary-review.md` |

## Order of work

1. Name research (no key needed), in parallel with the live site mode: server-side key, total spend budget, per-IP limit,
   kill switch, live error and budget-used states.
2. When the token is in `.env.local`: `pnpm build`, the $2 test, real shapes into fixtures, then the live audit.
3. Plugin manifest and skill packaging (the Mora plugin layout), the `/api/mcp` endpoint (`mcp-handler`), npm pack.
4. Rename, then the Vercel preview, then the private repo and CI.
5. Fix rounds: capture, independent review, fix, re-capture. At most four.
