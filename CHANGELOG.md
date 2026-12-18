# Changelog

The npm package `threadreceipt` (command line, library and MCP server). The Claude Code plugin has its own
changelog: [`plugins/threadreceipt/CHANGELOG.md`](./plugins/threadreceipt/CHANGELOG.md).

## 0.5.1 (2026-12-18)

- The package's repository link points to `github.com/mora-marketer/threadreceipt`; the GitHub organization was
  renamed from `Mora-AI-Content-Studio`, and old links redirect. `mcpName` now matches the MCP Registry entry
  (`com.threadreceipt/threadreceipt`). No change to the command line, library or MCP server.

## 0.5.0 (2026-12-14)

- **Threads with no X token** (ADR 0011). `--thread` reads the author's thread through FxTwitter's unrolled thread
  (`api.fxtwitter.com/2/thread/{id}`), free, for everyone; with `X_BEARER_TOKEN` set, X search is the fallback when
  FxTwitter returns no thread (before, a token sent every thread to X). Such a thread carries the new reason
  `thread_unrolled_by_third_party` and is never better than `unknown`. A post FxTwitter dropped or that was deleted
  shows as a gap, and a later post whose reply reference is missing is shown with `thread_start_unknown`.
- `thread_needs_x_token` now means FxTwitter returned no thread; `thread_post_unplaced` no longer mentions X search.

## 0.4.0 (2026-12-13)

- **Changed default (breaking for token users):** with `X_BEARER_TOKEN` set, a single post is now read through
  FxTwitter first, so it comes back `unknown` (exit 3) where it used to be `complete` (exit 0). Use `--source x` for
  the old behaviour. The MCP server and plugin have no such switch yet.
- No X account needed. Posts and articles are read through FxTwitter (`api.fxtwitter.com`, free, no key) by default.
  With `X_BEARER_TOKEN` set, the official X API is the fallback when FxTwitter can't find or read a post, and reads
  threads. `--source auto|x|fxtwitter` chooses (`x` is the old behaviour). The token is sent only to `api.x.com`.
  Library: `fxTwitterSource`, `pickSources` and `IngestOptions.fallback` (ADR 0010).
- Every result says where it came from (`retrieved_from: fxtwitter`). FxTwitter results are at most `unknown`, with
  `third_party_unverified` and the `edits_not_checked` hint. New reasons: `not_found_unconfirmed` (FxTwitter's 404,
  which can't tell deleted from protected), `third_party_failed`, `thread_needs_x_token`, `media_linked`,
  `article_embed_not_included`. New hint: `repost_original_shown`.
- Images and video come back as links to `pbs.twimg.com` and `video.twimg.com` (anything else is dropped), with the
  author's alt text: `Image:`, `Video:` and `GIF:` lines in Markdown, `media` on items, quoted posts and article
  blocks in JSON. The official query now asks for media. `media_not_included` now means media that couldn't be linked.
- Articles read through FxTwitter keep their structure: headings, lists, code, links and images in place.
- A repost link shows the original post in full, for both sources, instead of `repost_not_expanded`.
- Markdown: an `Article text:` (or `Quoted article text:`) label before an article's body, and one list's items on
  adjacent lines.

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
