# Engineering review: architecture and ADRs

Reviewed: `audit/architecture-comparison.md` part 2, `docs/adr/0001` to `0006`, and the CEO review, at commit
`9d2bb3f`. Run with gstack `/plan-eng-review` on 2026-12-09.

**Decision authority.** The founder delegated every decision except owner, licence, name, Arc Pro and spend. The lead
resolved each finding below under that instruction and recorded the reason. Nothing here touches a reserved decision.

## Scope challenge

- **What already exists:** nothing in this repo. Reusable outside: zod 4 for validating untrusted JSON, Node's
  `util.parseArgs` for the CLI, Vitest and Playwright. No competitor code is adopted (`audit/licenses.md`).
- **Minimum slice:** fixtures → `ingest()` → `render()` → CLI → Next.js page on fixtures. Live fetch, budget, rate
  limits and deploy are deferred to after the X API test.
- **Complexity:** about 9 core source files, 1 CLI file, about 6 web files, plus fixtures and tests. That trips the
  8-file gate. A smaller arrangement (one `core.ts`) would hide the four internal seams and make the renderer and the
  coverage check impossible to test separately. **Resolved: original arrangement**, files split by the knowledge they
  own, not by pipeline order.
- **Scope result:** scope accepted as-is.

```
REALITY: premise-table pass 0 unverified claims carried into code; the article-field shape is gated by the X API test docs/discovery-decision.md:55
REALITY: already-done pass no code exists yet; git log shows docs only docs/STATUS.md:1
REALITY: surface-check pass Next 16 removed next lint (context7, v16.4.5 docs); Biome chosen instead audit/architecture-comparison.md:130
REALITY: binding-decisions pass founder decisions recorded and honoured: official API + import only, no FxTwitter docs/adr/0001-provider-access.md:1
REALITY: numbers pass dependency figures are npm view metadata, labelled as such audit/architecture-comparison.md:84
REALITY: deferred-asks pass no linked issue docs/STATUS.md:1
REALITY: pr-count pass local commits only, no PRs; one commit per finished unit docs/STATUS.md:1
```

## 1. Architecture

### Two shapes

**Shape A (chosen).** One deep module.

```ts
ingest(input: IngestInput, source?: XSource): Promise<IngestResult>
render(result: IngestResult, format: 'markdown' | 'json'): string
interface XSource { lookup(id: string): Promise<RawResponse>; conversation(rootId: string, author: string): Promise<RawResponse> }
```

**Shape B (rejected).** Export the pipeline stages: `parseUrl`, `fetchPost`, `normalize`, `assessCoverage`,
`renderMarkdown`, `renderJson`, and let each caller compose them.

B is shallow and temporally decomposed. Every transport would re-implement the order, and one that skips
`assessCoverage` produces Markdown without a status, which is the bug this project exists to prevent. A hides the
order and makes a status-less result impossible to build. Depth argument: two functions and one result type expose
the whole capability; B exposes six functions and their ordering rules.

### Finding A1 (high, confidence 9/10): where normalisation lives

The ADRs didn't say whether an `XSource` returns domain objects or raw API JSON. If adapters normalise, the live
adapter and the import path each grow their own normaliser: two ways to do one task (red flag 6).

**Resolved:** `XSource` returns raw official-API responses; normalisation and thread logic live once in the core.
The recorded adapter replays saved responses. One file format, the **recording**
(`{ lookup: <response>, conversation?: <response> }`), serves fixtures, imports and tests. Import of a saved API
response is the same recording format. ADR 0003 gets this line.

### Finding A2 (high, 9/10): the status header can be forged by post text

If the Markdown status line sits in the body, a post containing `Status: complete` or a `#` heading can impersonate
it for an agent that skims.

**Resolved:** the status, reasons and source go in YAML frontmatter, always the first bytes of the output, before
any source text. Source text never appears above it. Line-leading Markdown control sequences in plain post text
(`#`, `>`, fences, list markers) are backslash-escaped so a post can't create headings or fences in our document.
That counts as formatting under X's display terms. Each post body is preceded by a fixed attribution line. A fixture
tests this.

### Finding A3 (medium, 8/10): reasons listed in several places

Reason codes appear in the core, the Markdown header, the site's copy and the skill's instructions: a hand-synced
list (red flag 8).

**Resolved:** one exported `as const` array of reasons in the core. The site maps each to copy through an exhaustive
`switch` that fails typecheck on a new reason. The skill points to `--help`, which prints the list from the same
array.

### Finding A4 (medium, 8/10): importable internals

**Resolved:** the package `exports` map exposes only `.` (`ingest`, `render`, types, `recordedSource`,
`xApiSource`) and the CLI `bin`. Deep imports fail.

### Finding A5 (medium, 7/10): the daily budget doesn't hold across serverless instances

ADR 0004 says "hard daily budget, checked before each call". An in-memory counter is per instance, so it isn't hard.

**Resolved (deferred to the site-live gate):** the hard ceiling is the X account's prepaid credit balance, which
can't be overspent. The per-instance counter is a soft limit. A shared counter (for example a KV store) is added
only if the founder approves going live. ADR 0004 gets this correction.

### Production failure per path

| Path | Realistic failure | Handled by |
|---|---|---|
| Live lookup | 429 or credits exhausted | `unavailable` with `rate_limited` or `quota_exhausted`; CLI exit 4 |
| Thread search | Recent search covers only 7 days; T1 and T2 in the baseline are older | Use full-archive search (open to pay-per-use per docs); if it's unavailable to the key, `unknown` with `thread_continuation_unverified` |
| Thread search | 300-post thread | Capped at 100 posts per request, one page by default; `partial` with `thread_truncated_by_limit` |
| Article | `article` field absent or plain text only | `partial` with `article_structure_unavailable` |
| Import | Wrong JSON | `RecordingError` with the zod path; exit 2 |

### Distribution

npm publish, the Claude Code plugin manifest and site deploy all need the founder (owner, name). The slice builds
local artefacts only: `pnpm build` produces the package `dist/` and the Next build. A CI workflow file is written but
can't run without a remote.

## 2. Code quality

- One renderer for both formats: JSON is `JSON.stringify` of the result with stable key order. Markdown is
  frontmatter plus blocks. No second Markdown path in the site; the site shows `render()` output.
- Errors: typed `IngestError` classes only for caller mistakes (bad input, bad recording). Upstream problems are not
  thrown; they become statuses. No catch-all that turns an upstream error into an empty success.
- The CLI keeps file writes, env reads and exit codes out of the core (ADR 0003).
- No issues beyond the findings above.

## 3. Tests

Framework: none yet. Vitest 5 for core, CLI and eval; Playwright for the site (ADR 0006).

```
CODE PATHS (proposed)                                      USER FLOWS (site, fixture mode)
[+] identity.ts parseXUrl                                  [+] Paste URL → convert → read → copy
  ├── [GAP] x.com / twitter.com / mobile / www               ├── [GAP] [→E2E] complete fixture
  ├── [GAP] /status/ID, /i/article/ID, /i/web/status/ID      ├── [GAP] [→E2E] partial fixture shows reasons
  └── [GAP] reject: other hosts, userinfo, bad ID, empty     ├── [GAP] [→E2E] unavailable fixture: no empty success
[+] ingest.ts                                                ├── [GAP] [→E2E] copy and download equal render()
  ├── [GAP] url + recorded source → each manifest case       ├── [GAP] [→E2E] keyboard only, 390px width
  ├── [GAP] text → user_supplied, never complete             └── [GAP] [→E2E] invalid URL message
[+] normalize.ts (post, note_tweet, article blocks, thread)
  ├── [GAP] every block type, unknown block kept
  └── [GAP] UTF-16 entity ranges with emoji
[+] coverage.ts
  ├── [GAP] each status and reason from the manifest
  └── [GAP] precedence: unavailable > user_supplied > partial > unknown > complete
[+] render.ts
  ├── [GAP] gold Markdown and JSON per case (golden)
  └── [GAP] forged-status post cannot precede frontmatter
[+] cli.ts
  ├── [GAP] exit codes 0/2/3/4, -o path traversal rejected
  └── [GAP] token never in stdout, stderr or files
[+] parity: core = CLI = route JSON (minus fetchedAt)
EVAL: eval:offline over the manifest, regression vs baseline

COVERAGE: 0/22 paths tested (nothing built yet)
```

Value cards for the critical paths are in the test-plan artifact. Required regressions: none (no existing code).
Tests to retire: none.

## 4. Performance

Render is linear in blocks; the largest fixture (about 150 blocks) is tiny. Live latency is the API's. Every network
call has a timeout (10 s) and no retries on 4xx. Thread fetch is one search request by default. No issues found.

## Outside voice

Codex outside voice is disabled in config (`codex_reviews: disabled`). A fresh Opus reviewer runs on the built slice
instead, per the founder's global rules.

## ADR amendments applied

- ADR 0003: `XSource` returns raw API responses; the recording format serves fixtures and imports (A1).
- ADR 0002: status lives in YAML frontmatter first; line-leading Markdown escaping in plain text (A2); reasons are
  one exported list (A3).
- ADR 0004: the prepaid balance is the hard ceiling; the per-instance counter is a soft limit (A5).

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | CLEAR | mode: HOLD_SCOPE, 1 critical gap (resolved) |
| Outside Review | codex (disabled in config) | Independent 2nd opinion | 0 | disabled | no completed external review |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | CLEAR | 5 issues, 0 critical gaps |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | not run | — |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | not run | — |

- **OUTSIDE COVERAGE:** codex disabled by config; no completed external review. Fresh Opus cold review planned
  after the slice.
- **VERDICT:** CEO + ENG CLEARED — ready to implement the local fixture slice. Both are self-reviews by the builder, in the same context, with the outside voice disabled; an independent Opus cold review is running and its findings are fixed before the recording format and CLI contract are final.

**UNRESOLVED DECISIONS:**
- + 1 unresolved from prior reviews
