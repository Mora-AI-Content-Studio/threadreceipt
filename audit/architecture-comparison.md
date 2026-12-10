# Architecture comparison

Part 1 traces how the main competitors turn a URL into Markdown (code read at pinned SHAs). Part 2, written in
Phase 2, compares the layouts we could build.

## Part 1: competitor dataflows

### x-md (`pc-style/x-md@2fc67fd`)

```
URL ──parseStatusUrl (STATUS_PATH regex; status URLs only)
    ──withCache(post-snapshot key v7, TTL 3600 s, shared across callers)
        └─fetchPosts (lib/tweet-fetch.ts)
             FxTwitter /2/thread ──fail──▶ FxTwitter /2/status ──fail──▶ syndication CDN
                                                            ──fail──▶ Context.dev ──▶ Firecrawl (if keys set)
    ──renderSnapshot: warnings[] only for thread cap or non-FxTwitter source
    ──renderThreadMarkdown (Post/Reply labels, Source lines) ──▶ Markdown body or JSON {markdown, posts, warnings}
```

- Coupling: provider chain, cache, quotas, analytics and rendering live in one `lib/` of about 22k lines, deployed
  on Vercel with Redis.
- Error semantics: typed `ConvertError` with code and HTTP status, RFC 9457 bodies. Degradations that keep the
  FxTwitter source label produce no warning, for example the thread outage (`lib/tweet-fetch.test.ts`).
- Tests: 68 Vitest files with mocked upstreams. `bench/` measures latency and import throughput, not fidelity.

### heyjello/x-to-markdown (`953fabe`)

```
URL ──parse ──X API v2 /2/tweets/:id (bearer) ──[recent search conversation_id, 7 days] ──render ──file
```

- About 830 lines, one author, official API only. Articles use `article.plain_text`, so structure is lost. No status.

### mijomajic/x-to-md (`655c0b0`)

```
URL ──FxTwitter /2/status or /2/thread ──parsePostResponse (same-author filter, focal check)
    ──markdown.ts (Draft.js blocks, entities, UTF-16 ranges) ──{schemaVersion, ok, kind, markdown, warnings[]}
```

- Best article renderer and warning model seen. Weakness: a failed thread check silently returns `kind: "post"`.

### runesleo/x-reader (`0c7a128`)

```
URL ──tiers: oEmbed+FxTwitter probe ─▶ FxTwitter ─▶ Jina (articles) ─▶ Jina ─▶ Playwright session
    ──evidence.build_receipt ──{status: PASS|PARTIAL|UNKNOWN|FAIL, reason_code, components{...}}
```

- Best status model seen. Weakness: it does not fetch threads or parse article blocks, so the receipt describes
  text, not structure.

### Pattern across all of them

Every tool mixes three concerns: retrieval (which source answered), normalisation (what blocks exist) and claims
(what the output says about itself). None keeps an explicit record of what was expected against what was received.
The gap we would fill sits between normalisation and rendering: a coverage step that compares the expected scope
(posts in the thread, blocks in the article) with what was retrieved, and puts the result in both the Markdown and
the JSON.

## Part 2: our options

Written 2026-12-09 after the discovery decision. Dependency figures are from `npm view` on that date (registry
metadata, not installs): next 16.5.1 is 198 MB unpacked with 7 direct deps; vite 8.4.2 is 2.6 MB with 5; hono 5.0.0
is 0.7 MB with 0; zod 4.6.7 has 0; vitest 5.1.2 has 13.

### The core interface (decided first, because every option shares it)

One deep module. Callers learn two functions and one result type:

```ts
ingest(input: { url: string } | { apiResponse: unknown; url?: string } | { text: string; url?: string },
       source?: XSource): Promise<IngestResult>
render(result: IngestResult, format: 'markdown' | 'json'): string
```

- `XSource` is the only seam that varies, and it has two adapters: the live official API (token from the
  environment) and recorded JSON (imports, fixtures, tests). Two adapters make it a real seam.
- URL identity, normalisation, coverage and status are internal seams, tested through `ingest` plus a few direct
  unit tests on the URL parser.
- `IngestResult` always has a status. There is no way to get Markdown without one.

### Repo shape

| | A. Two-member pnpm workspace: one published package (core + CLI bin) and `apps/web` | B. Full workspace: core, providers, cli, mcp, web | C. Single package, site inside it |
|---|---|---|---|
| Contributor ease | One package to learn; web is separate and optional | Five packages for about 2k lines of core | Site deps leak into the CLI install |
| Test speed | Core and CLI tests run without Next | Same, plus cross-package build steps | Slowest; Next in every test run |
| Core portability | Zero framework deps; runs in Node, edge and browser | Same | Weakest |
| Deploy cost | Site deploys alone | Same | Same |
| Verdict | **Chosen** | Split later only at a real runtime or credential seam (for example an MCP bin with its own deps) | Rejected |

The skill sits at the repo root (`skills/<name>/SKILL.md` plus `.claude-plugin/`), as in openaeo, and calls the
CLI. It is instructions, not a second implementation.

### Web

| | A. Next.js 16 App Router, one route handler for live conversion | B. Vite + React static site, plus a Hono API |
|---|---|---|
| Fit | The site needs a server anyway (operator key, budget, rate limits); one deployable | Two deployables, or Hono inside a platform function |
| Footprint | Heavy dev dependency (198 MB unpacked) | Light (about 3 MB) |
| Arc | Works (React, CSS modules) | Works |
| Docs and examples | Arc, Playwright and Vitest guides all target Next | Fewer examples |
| Verdict | **Chosen** for one deployable with server secrets; Next stays inside `apps/web` and never enters the core | Kept as the fallback if Next's weight hurts contributors |

### Stack (versions to pin at install, re-checked then)

TypeScript, Node 22.12 or later, pnpm workspace. Core: zod 4 for validating untrusted API JSON, no other runtime
deps. CLI: Node's `util.parseArgs`, no CLI framework. Tests: Vitest 5 (core, CLI, evals), Playwright (site e2e). Lint
and format: Biome 2 (one fast tool; `next lint` is gone in Next 16). Typecheck: `tsc --noEmit`.
