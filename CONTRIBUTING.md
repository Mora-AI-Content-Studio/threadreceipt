# Contributing

## Setup

Node 22.18 or later (scripts run `.ts` files directly) and pnpm 10. The published CLI itself needs only 22.12.

```bash
pnpm install
git config core.hooksPath .githooks   # pre-commit runs scripts/check-repo.mjs (no tracked node_modules links)
pnpm check                            # CI's steps before e2e: typecheck, lint, tests, offline eval, bundle check
pnpm e2e                              # builds, then Playwright; E2E_PORT=3517 runs it beside another run
pnpm eval:honesty                     # side-by-side eval (after pnpm build)
pnpm spend                            # maintainers: X API spend logged by live scripts
```

One test file: `pnpm vitest run packages/core/test/render.test.ts`. For a second checkout,
`scripts/worktree.sh <name>` makes a git worktree that links `node_modules` instead of installing it.

## How changes are made

- **Tests first.** A bug becomes a fixture before it's fixed. Fixtures are authored in `fixtures/author.ts`
  (`node fixtures/author.ts` regenerates `fixtures/recordings/` and `fixtures/manifest.json`). Every recording is
  checked against X's OpenAPI schema.
- **Gold files** (`fixtures/gold/*.md`) are exact. Change one only with a reason in the commit message.
- **Never weaken a status rule to make a test pass.** A result may be marked `complete` only when the rule in
  `docs/adr/0002-document-model-and-status.md` says so.
- **No generated text.** The tool never fills missing source text.
- **Two sources, named.** FxTwitter's public API first and the official X API as the fallback, and every result says
  which (`docs/adr/0010-free-source-first-and-media.md`). No cookies, logins or guest tokens, and no other sources.
- **The plugin bundle** (`plugins/threadreceipt/dist/`) is built from `packages/core/src`: run `pnpm bundle:plugin`
  after a core change and commit it, or CI fails. Bump `version` in the plugin's `plugin.json` (and its CHANGELOG)
  for every plugin release, or installed copies never update.
- **Reasons** live in one list, `packages/core/src/reasons.ts`. The CLI, site and skill read from it.
- **Arc components** in `apps/web/components/arc/` are installed with the shadcn CLI. Don't edit them, except for
  the local change recorded in `docs/design/page-plan.md`.

## Issues and pull requests

Open an issue for a bug or an idea first; a bug report is most useful with the link, the status and reasons you got,
and what you expected (never include your token). Pull requests run CI (`pnpm check`, plugin validation and the e2e
suite) and need it green. On `main`, production takes a new build only once CI passes.

## Releases

See [`.github/RELEASING.md`](./.github/RELEASING.md). In short: bump `version` in `packages/core/package.json`, add a
changelog entry, merge, then push the tag `v<version>`; GitHub Actions publishes to npm.

## Evals

- `pnpm eval:offline`: every fixture against its expected status, reasons and items; fails on any regression from
  `artifacts/evals/baseline.json` (update it only with a reason in the commit).
- `packages/core/test/thread-property.test.ts`: 500 generated reply graphs with damaged views, checked against the
  true thread.
- `pnpm eval:honesty`: the same recordings through threadreceipt and another open-source X-to-Markdown tool
  (`docs/eval-report.md` names it and gives the method).
- `evals/threadreceipt/`: agent evals for the plugin, run with `pnpm eval:plugin:smoke`, `pnpm eval:plugin:links` or
  `pnpm eval:plugin` (uses Claude, not the X API; see the plugin README). The scripts run on a copy of the folder with
  its links to the plugin resolved, since Claude Code's eval sandbox won't follow them.
- Scripts that call X append to `audit/spend-ledger.jsonl`; `pnpm spend` prints the total.

## Layout

- `packages/core`: `ingest()`, `render()`, sources and the CLI.
- `apps/web`: the Next.js page.
- `plugins/threadreceipt`: the Claude Code plugin (skill, bundled CLI and MCP server), listed in
  `.claude-plugin/marketplace.json`. Its agent evals are in `evals/threadreceipt`.
- `fixtures`: synthetic recordings, the manifest and gold Markdown.
- `docs`: status, decision, ADRs, reviews and the eval report.
- `audit`: the discovery audit, live-audit and eval scripts; `audit/vendor/` holds pinned clones (git-ignored).
- `.scratch`: specs and tickets (`docs/agents/issue-tracker.md`).
- `scripts`: repo checks, worktree setup and preview deploys.
