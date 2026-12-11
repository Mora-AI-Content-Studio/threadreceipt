# Releasing

There are two version numbers, released separately:

| What | Version lives in | Changelog | How users get it |
|---|---|---|---|
| npm package `threadreceipt` (CLI, library, `threadreceipt-mcp`) | `packages/core/package.json` | [`CHANGELOG.md`](../CHANGELOG.md) | `npx threadreceipt` fetches the latest release on its own; a global install updates with `npm update -g threadreceipt` |
| Claude Code plugin | `plugins/threadreceipt/.claude-plugin/plugin.json` | [`plugins/threadreceipt/CHANGELOG.md`](../plugins/threadreceipt/CHANGELOG.md) | Installed copies update only when this version changes. Third-party marketplaces don't auto-update by default: users turn it on in `/plugin`, Marketplaces, or run `claude plugin update threadreceipt@threadreceipt` |

Both follow semantic versioning: a patch for fixes, a minor version for new features (before 1.0, also for breaking
changes, which the changelog says plainly).

## Releasing the npm package

1. In a pull request, set `version` in `packages/core/package.json` and add `## <version> (YYYY-MM-DD)` at the top of
   `CHANGELOG.md`. Merge it once CI is green.
2. Tag the merge commit and push the tag:

   ```bash
   git tag v0.2.0 && git push origin v0.2.0
   ```

3. `.github/workflows/release.yml` checks that the tag, the package version and a dated changelog entry agree and that
   the version isn't on npm yet, runs the typecheck, tests and offline eval, publishes with provenance, and creates
   the GitHub release from the changelog entry.

If the plugin bundles core changes, release the plugin too: `pnpm bundle:plugin`, bump `plugin.json` and add a
plugin changelog entry, in the same or a following pull request.

## One-time setup (maintainer with npm owner rights)

1. On npmjs.com, open the `threadreceipt` package, **Settings**, **Trusted publishing**, and add a GitHub Actions
   publisher: organisation `Mora-AI-Content-Studio`, repository `threadreceipt`, workflow `release.yml`,
   environment `npm`. Allow `npm publish`.
2. Optional, recommended: in the GitHub repository, **Settings**, **Environments**, `npm`, add yourself as a required
   reviewer, so each publish waits for one click of approval.
3. Optional: once a release has gone out this way, set the package's publishing access on npmjs.com to require
   two-factor authentication and disallow tokens, so trusted publishing is the only way to publish.

Until step 1 is done, a pushed tag fails at the publish step and nothing is released.
