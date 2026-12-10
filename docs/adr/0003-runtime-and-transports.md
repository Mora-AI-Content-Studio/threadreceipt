# 0003. One core, thin transports

Status: accepted for the local fixture slice, 2026-12-09

## Context

gitingest and repomix both run one core behind thin web and CLI shells (`audit/notes/cluster-c.md`). x-md mixes
providers, cache, quotas and rendering in one `lib/` (`audit/architecture-comparison.md`).

## Decision

- The core is plain TypeScript with no framework dependency: `ingest()` and `render()` (see
  `audit/architecture-comparison.md` part 2). It runs in Node 22.12+, edge runtimes and the browser.
- Transports are adapters over the core and hold no conversion logic:
  - CLI: `bin` in the same package. Markdown to stdout by default, `--json`, `-o <file>`, stable exit codes
    (0 complete, 3 partial, unknown or user-supplied, 4 unavailable, 2 usage error, 1 internal error).
  - Site: a Next.js server action in `apps/web` (`lib/convert.ts`), with no public JSON route. In the preview it
    serves synthetic samples only; going live adds the operator key, budget and rate limits there.
  - Skill: `skills/<name>/SKILL.md` that calls the CLI and tells the agent how to read the status.
  - MCP: deferred; if added, one read tool over the same core.
- A parity test runs the same fixtures through the core, the CLI and the route handler and compares the JSON,
  ignoring `fetchedAt`.

- `XSource` returns raw official-API responses (`lookup(id)`, `conversation(rootId, author)`). Normalisation and
  thread logic live once, in the core. Two adapters: `xApiSource(token)` for live calls and `recordedSource(recording)`,
  which replays a saved **recording** (`{ lookups: { [id]: response }, conversation? }`). Fixtures and imports use the same recording
  format. Every source declares a trust level: `live`, `fixture` (tests only) or `import` (capped at `unknown`).
  (Eng review A1, cold review finding 1.)
- The package `exports` map exposes only `.` and the CLI bin; deep imports fail. (Eng review A4.)

## Consequences

The core can't use Node-only APIs. File writes and environment reads live in the CLI, not the core.
