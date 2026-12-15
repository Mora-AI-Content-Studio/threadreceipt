# Changelog

## 0.4.0 (2026-12-14)

- Bundles threadreceipt 0.5.0. Threads work with no X token: they are read through FxTwitter (ADR 0011). The optional token is now only the
  fallback, for a post FxTwitter can't find or a thread it can't return. The skill reads the new reason
  `thread_unrolled_by_third_party`.

## 0.3.0 (2026-12-13)

- Bundles threadreceipt 0.4.0. The X token is now optional: without it, posts and articles are read through
  FxTwitter, free, and marked "not verified"; with it, threads work and X is asked when FxTwitter can't find a post.
- Images and video come back as links with the author's alt text, and articles keep their headings, lists and images.
- The skill reads the new lines (`Image:`, `Article text:`) and reasons (`thread_needs_x_token`,
  `third_party_unverified`), and tells Claude not to describe an image it hasn't opened.

## 0.2.6 (2026-12-13)

- Bundles threadreceipt 0.3.0 (the same behaviour as 0.2.5; the MCP server reports version 0.3.0).

## 0.2.5 (2026-12-13)

- A quoted post now comes with its author: the X query asks for `referenced_posts.id.author_id`, so quotes no longer
  report `author_missing`.
- A quoted X Article now comes with its title and full text, which X already sent inside the quoted post. It is
  reported like any article (`article_structure_unavailable`, `article_text_unverified`); `article_body_missing` is
  now only for an article X sent without a body.

## 0.2.4 (2026-12-11)

- Listing icon: the final brand mark, the seven-square "t" with its foot cell in forest green.

## 0.2.3 (2026-12-11)

- Ready for the Claude plugin directory's checks: the server reads its token as
  `CLAUDE_PLUGIN_OPTION_X_BEARER_TOKEN` (the directory's accepted name), the bundled files no longer carry a URL in
  their header, the author name is the full organization name, and the unused `network` field is gone (the README
  states the one host it reaches, `api.x.com`).

## 0.2.2 (2026-12-11)

- Listing icon: the seven-square "t" on yellow, 512 px.

## 0.2.1 (2026-12-11)

- The eval suite moved out of the plugin to the repository's `evals/threadreceipt`, so an install carries only what
  runs: the manifest, the skill, the MCP config and the two bundled files.
- A display name ("threadreceipt: read X posts and threads"), a plainer description and search keywords for the
  plugin directory.

## 0.2.0 (2026-12-11)

- The plugin runs its own code: a local MCP server (`read_post`) and the command-line tool, both bundled in
  `dist/` and run with `node`. Nothing is installed or downloaded at run time, so Claude Code's auto mode doesn't
  block it, and the code matches the plugin version.
- The X token is a plugin setting, masked and kept in the system credential store, instead of a shell variable.
- The skill says not to guess a missing post's number or a missing image's content, and not to claim more about a
  saved file than the result shows (found by the plugin evals).
- Declares the one host it reaches, `api.x.com`.

## 0.1.1 (2026-12-11)

- The plugin moved to its own folder, so an install carries only the plugin, not the whole repository.
- The skill fires for saved API responses too, and runs the command on its own (found by the eval pilots).

## 0.1.0 (2026-12-10)

- First version: one skill that runs `npx threadreceipt` for X links.
