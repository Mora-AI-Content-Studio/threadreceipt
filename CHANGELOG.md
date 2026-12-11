# Changelog

The npm package `threadreceipt` (command line, library and MCP server). The Claude Code plugin has its own
changelog: [`plugins/threadreceipt/CHANGELOG.md`](./plugins/threadreceipt/CHANGELOG.md).

## 0.2.0 (2026-12-11)

- New command `threadreceipt-mcp`: a local MCP server over stdio for any MCP client, with one read-only tool,
  `read_post` (a link, an optional thread flag, Markdown or JSON). It reads `X_BEARER_TOKEN` (or
  `CLAUDE_PLUGIN_OPTION_X_BEARER_TOKEN`, the name the Claude Code plugin uses).

## 0.1.0 (2026-12-10)

- First release: `npx threadreceipt <link>` turns an X post or thread into Markdown or JSON with a status
  (complete, partial, not verified, unavailable) and the reasons, through the official X API only.
- `--import` reads a saved API response, `--text` wraps pasted text; neither is ever marked complete.
