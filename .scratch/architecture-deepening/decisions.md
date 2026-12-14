# Architecture deepening (2026-12-13)

Source: an `/improve-codebase-architecture` review of the hot spots in the last 150 commits. It named six candidates. The
founder asked for them to be planned and built without the interview step, so the calls below were made on their
behalf and are recorded here for review. Branch `arch/deepening`, worktree `../social-ingest-arch`. Not pushed: a
push to `main` deploys production.

## Built

| # | Candidate | Commit | Outcome |
|---|---|---|---|
| 1 | One metered source for the site's spend guard | `752cadd` | `apps/web/lib/metering.ts` wraps any `XSource`; the shared store and the in-memory total are two `SpendLedger` adapters. `convertUrl` reads one `refusal()`. |
| 5 | Request limits in one module | `d52c530` | `packages/core/src/limits.ts`; CLI help and the truncation reason read it. ADR 0004 amended. |
| 2 | One `read_post` definition for both MCP transports | `31542a8` | `packages/core/src/tool.ts`; `/api/mcp` derives its zod shape; a test compares the two listings. |
| 3 | Recordings typed by core's `Recording` | `172d0eb` | `fixtures/author.ts` imports core's type and is now type-checked (it had drifted in four cases). |
| 4 | One recording-backed X stand-in | `875ab33` | `fixtures/x-standin.ts`; every fixture now also runs through the real `xApiSource`. |

## Calls made without the founder

- **Behaviour on a refused call stays as it was.** When the budget runs out partway through a thread, the site
  still shows "budget used" and discards the partial result, even though the earlier calls were billed. The code
  comment shows this was deliberate. Showing the partial result with a reason would be a product change (a new
  reason in `reasons.ts`, ADR 0002, site copy), so it is left as an open question below.
- **The refusal stays out of core.** A refused call still answers `ingest` with a stand-in 429 so it stops asking.
  The stand-in now lives in one place (`metering.ts`), and the visitor's state comes only from `refusal()`.
- **The site's pre-check stays at three calls ($1.665).** Pricing all eight calls of a thread up front ($5.88 at
  page size 25) would exceed the $5 monthly cap and switch live conversion off on production. A test pins it.
- **The reason text keeps "four pages" in words.** It is built from `MAX_SEARCH_PAGES` so it follows the limit, and
  today's text, and every gold file, is unchanged.
- **Metering stays in `apps/web`, not core.** Its only callers are the site's two ledgers. Moving it to core would add
  public npm exports for no second caller.

## Left out, and why

- **The audit scripts' metering** (`audit/scripts/live-audit.mjs`, `xapi-test.mjs`). They call paid X with no
  base-URL override, so a refactor can't be run or checked without spending. `xapi-test.mjs` is raw fetch, not an
  `XSource`, so it isn't a copy of the same steps anyway.
- **Shared builders for the property and live-findings tests** (part of candidate 3). Their builders are small and
  shaped by their own tests; a shared module would have one real caller. The real fault was the untyped
  `author.ts`, which is fixed.
- **The live-gate and core MCP tests keep their own fakes** (part of candidate 4). They check the Authorization
  header and unreadable bodies, which the stand-in doesn't model.
- **Candidate 6, recordings that check which conversation was asked for.** Speculative: it changes the recording
  format for a bug class that `thread_conversation_unknown` and the `xApiSource` query test already cover. Not
  built; worth revisiting only if a wrong-conversation bug turns up.

## How it was checked

- Typecheck (now including `fixtures/`), lint, all 483 unit tests, the offline eval (67/67, gold 9/9, no regressions),
  the plugin bundle check and both `claude plugin validate` runs pass on the branch.
- A fresh Opus review of the whole diff found no must-fix or should-fix problems. Its one nit (the e2e mock's comment)
  is fixed in `99de5da`.
- **E2E, with two caveats.** `pnpm e2e` as written fails in the worktree: Turbopack's `next build` can't find `next`
  through the symlinked `node_modules`. The suite passed (108 passed, 4 device skips) on a `next build --webpack`
  build with the cached Chromium 1254 (`PW_CHROMIUM_PATH`). The production Turbopack build of this branch is
  unverified until CI or Vercel runs it.
- **Dependencies were the main checkout's**, which had another session's uncommitted `package.json` and lockfile
  changes (Playwright asking for Chromium 1255 is the sign). CI on the branch's own lockfile is the first exact run.
- Not run: `pnpm eval:plugin` (paid; the stdio tool listing is byte-identical) and the audit scripts (paid X calls).

## Merging

Rebased onto `main` at `da58e66` (after the node_modules symlink fix). One conflict: `main` had moved `clientIp` into
`apps/web/lib/request.ts`, and the branch's `route.ts` still defined it; resolved by keeping the shared schema and
using `lib/request`. After the rebase: typecheck, 503 unit tests, the offline eval (no regressions) and the bundle
check pass. `pnpm lint` fails on one formatting error in `apps/web/app/page.tsx`, which comes from `main` and fails
there too; the branch doesn't touch that file. If `packages/core/src` changes on `main` before the merge, re-run
`pnpm bundle:plugin` after merging rather than resolving `plugins/threadreceipt/dist/*.mjs` by hand.

## Follow-ups done the same night

- `SAMPLES` read from the manifest (`7d67d2f`), once the other session's edits to that block had landed. Values
  compared identical before and after; the manifest stays out of the browser bundle (the client imports only a type).
- From the retro: `pnpm check` (what CI runs before e2e), a tracked-symlink guard in pre-commit and CI, a bundle that
  is the same wherever it is built, `E2E_PORT` and a cached-Chromium fallback for e2e, `scripts/worktree.sh`, and Biome
  following `.gitignore` (`d136445`, `6d801ec`).
- Production waits for CI (`5a4ad24`): a Vercel deployment check holds the domain until the `check` job passes.
  Verified on `7d67d2f` (ready 04:59:49 UTC, domain assigned 05:02:57 when the check passed).

## Questions for the founder (answered)

1. When the budget runs out partway through a thread, should the site show the partial result it already paid for?
   Decided 2026-12-13: keep "budget used".
2. ~~Merge~~: merged and pushed on 2026-12-13 at the founder's direction.
