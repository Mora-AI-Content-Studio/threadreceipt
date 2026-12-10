# Trust-boundary review, 2026-12-10

A fresh Opus reviewer, read-only, reviewed the site's live path (`apps/web/lib/live.ts`, `app/actions.ts`,
`lib/convert.ts`), the cost model (`packages/core/src/cost.ts`), the MCP route (`app/api/mcp/route.ts`) and the
round-2 thread fixes (8698d7e). No critical findings. The token does not leak (checked: responses, errors, logs,
client bundle, Markdown), the base-URL lock holds, and per-instance reservation is sound under concurrency.

| # | Severity | Finding | Resolution |
|---|---|---|---|
| 1 | high | The budget lives in each instance's memory (and the page and `/api/mcp` hold separate copies), so it is not the $10 cap on Vercel | Open, for the founder. Not fixable without a shared store (Upstash or Vercel KV, a new account). Until then: keep Vercel deployment protection on, keep the X prepaid balance at or under what remains of $10 with auto-recharge off. Documented in ADR 0004. |
| 2 | high | 8698d7e: on a side chain, a self-reply whose parent search missed was dropped with no reason, so a numbered side chain read `complete` (false complete) | Fixed test first: fixture T19, new reason `thread_post_unplaced` (unknown). T18 now also carries it. Third and last repair round on thread assembly; further findings there go to a person. |
| 3 | medium | Worst-case cost allowed 10 expansions per request regardless of page size | Fixed: `(3n + 10)` posts and authors per request. A 25-post search reserves $1.28; one conversion $1.67. |
| 4 | medium | A NaN in spend would disable the budget check | Fixed: checks written as `!(a <= b)`; non-finite billed costs charge the worst case. Test added. |
| 5 | low | `x-forwarded-for` trust; the per-IP map never forgets | Map pruned past 10,000 addresses. The header is set by Vercel's edge; behind another proxy it can be spoofed, and the per-IP limit is a courtesy limit only. |
| 6 | low | After a cycle or missing parent, the root's chain is shown with the linked post | Documented limit (ADR 0002), reported partial. |
| 7 | low | Sample links matched case-sensitively, so `Ada_Example` made a paid live lookup | Fixed, test added. |
| 8 | low | A wrong `X_API_BASE_URL` message reached visitors | Fixed: a source configuration error turns live off. Test added. |
| 9 | low | Reason text said "100 posts"; no `server-only` import in `live.ts` | Text fixed. `server-only` not added: only server code imports `live.ts`, and the client imports types only. |
