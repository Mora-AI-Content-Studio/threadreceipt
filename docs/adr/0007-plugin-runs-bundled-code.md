# 0007: The Claude Code plugin runs bundled code, with the token as a plugin setting

Date: 2026-12-11. Status: accepted.

## Context

Plugin 0.1.x told Claude to run `npx -y threadreceipt@0.1`. In Claude Code's auto mode, download-and-run with a
secret in the environment is refused ("Undermining Oversight"), so the main path failed for users in that mode, and
the alternative was asking users to `npm install -g`. Comparable tools (audit/vendor, 2026-12-10) mostly launch with
`npx`, `bunx` or `uv` and read the key from the shell; none ships its own bundled program or a plugin setting.

## Decision

- The plugin ships two single-file programs in `plugins/threadreceipt/dist/`, bundled from `packages/core/src` by
  `packages/core/scripts/bundle-plugin.mjs` (rolldown, unminified, about 210 KB each): the CLI and a local MCP server
  (`src/mcp.ts`, a stdio JSON-RPC loop without the SDK, one tool `read_post`, the same as the site's `/api/mcp`).
  Claude Code starts the server with `node`; nothing is installed or downloaded at run time, and the code is pinned
  to the plugin version. CI checks the bundle matches the source.
- The X token is `userConfig.x_bearer_token` (`sensitive: true`, `required: true`), passed to the server's
  environment only (as `CLAUDE_PLUGIN_OPTION_X_BEARER_TOKEN`, the name the plugin directory accepts). 2026-12-11:
  the directory accepts local MCP servers and bundled programs only from Verified organizations; Mora's request is
  open, so the directory listing waits on it.
- The npm package keeps the CLI and gains `threadreceipt-mcp` (0.2.0) for people outside Claude Code.

## Consequences

- Needs Node 22.12+ on the user's PATH (Claude Code doesn't guarantee it); the README says so.
- Verified 2026-12-11: auto mode runs the bundled CLI (saved-file case). Not yet verified: an agent calling
  `read_post` with the token set through the plugin setting (needs the founder's token in the credential store).
- Plugin evals use a Claude judge by founder decision (2026-12-10), so their numbers are an internal check, not a
  published result (`evals/threadreceipt/PREREG.md`).
