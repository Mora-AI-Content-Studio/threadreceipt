# Changelog

The npm package `threadreceipt` (command line, library and MCP server). The Claude Code plugin has its own
changelog: [`plugins/threadreceipt/CHANGELOG.md`](./plugins/threadreceipt/CHANGELOG.md).

## 0.3.0 (2026-12-13)

- A quoted post now comes with its author. The X query asks for `referenced_posts.id.author_id` (on lookups and
  thread search), so quotes no longer report `author_missing`.
- A quoted X Article now comes with its title and full text, which X already sent inside the quoted post. It is
  reported like any article (`article_structure_unavailable`, `article_text_unverified`); `article_body_missing` is
  now only for an article X sent without a body. JSON: `quoted.article` (`{ title }` or `null`). Markdown: a
  `Quoted article title:` line before the quoted article's text.
- The package exports `READ_POST_TOOL`, the one `read_post` tool definition both MCP transports use, and
  `MAX_THREAD_REQUESTS` with the other request limits. `--thread` help reads the limit from it.

## 0.2.0 (2026-12-11)

- New command `threadreceipt-mcp`: a local MCP server over stdio for any MCP client, with one read-only tool,
  `read_post` (a link, an optional thread flag, Markdown or JSON). It reads `X_BEARER_TOKEN` (or
  `CLAUDE_PLUGIN_OPTION_X_BEARER_TOKEN`, the name the Claude Code plugin uses).

## 0.1.0 (2026-12-10)

- First release: `npx threadreceipt <link>` turns an X post or thread into Markdown or JSON with a status
  (complete, partial, not verified, unavailable) and the reasons, through the official X API only.
- `--import` reads a saved API response, `--text` wraps pasted text; neither is ever marked complete.
