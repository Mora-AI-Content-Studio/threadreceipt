<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/readme-banner-dark.png">
  <img alt="threadreceipt" src=".github/assets/readme-banner-light.png" width="100%">
</picture>

[![License: MIT](https://img.shields.io/badge/license-MIT-f2e54b.svg?labelColor=000000)](./LICENSE)
[![npm](https://img.shields.io/npm/v/threadreceipt.svg?label=npm&labelColor=000000&color=f2e54b)](https://www.npmjs.com/package/threadreceipt)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-f2e54b.svg?labelColor=000000)](./plugins/threadreceipt)
[![Honesty eval](https://img.shields.io/badge/honesty%20eval-0%20false%20completes-196118.svg?labelColor=000000)](./docs/eval-report.md)
[![Node](https://img.shields.io/badge/node-%E2%89%A522.12-f2e54b.svg?labelColor=000000)](./packages/core/package.json)

Turns an X post or thread into Markdown or JSON for an agent, and says whether the result is the whole source.

Most X-to-Markdown tools return whatever they get: when a thread search fails or an article comes back as a preview,
the output looks the same as a full one. This tool labels every result as one of:

- **complete**: everything in scope was retrieved;
- **partial**: something is known to be missing, and the result says what;
- **not verified** (`unknown`): it may be whole, but there's no way to check. A thread is never better than this,
  because X search can miss a post that nothing else points to;
- **unavailable**: nothing was retrieved, with the reason (deleted, protected, rate limited);
- **pasted text** (`user_supplied`): text the user pasted, not checked against X.

It reads X only through the official X API, with your own key. It never uses session cookies or unofficial
endpoints.

> Status: the CLI is on npm as `threadreceipt` (0.1.0). The repository is private for now, and the site runs as a
> protected Vercel preview that converts real posts through the official X API, plus synthetic samples.

## Command line

The CLI runs on Node 22.12 or later; development (tests, evals, fixture scripts) needs Node 22.18 or later. Converting
real posts needs an X API bearer token.

```bash
export X_BEARER_TOKEN=...            # official X API token; read from the environment only
npx threadreceipt https://x.com/user/status/123
npx threadreceipt https://x.com/user/status/123 --thread --json -o post.json
```

From a clone, `pnpm install && pnpm build`, then `node packages/core/dist/cli.js` runs the same CLI. From version 0.2.0
the package also has a local MCP server for any MCP client, `threadreceipt-mcp` (one tool, `read_post`; reads
`X_BEARER_TOKEN`).

Exit codes: 0 complete, 3 partial, not verified or pasted, 4 unavailable, 2 bad input, 1 internal error.
`--reasons` lists every reason code. `--import file.json` reads a saved response instead of calling X: either the raw
JSON from `GET /2/tweets/:id`, or a recording (`{ "lookups": { "<id>": { "status": 200, "body": ... } },
"conversation": ... }`) that can include a thread search. Imported results are never marked complete.

## Claude Code plugin

`plugins/threadreceipt/` is a Claude Code plugin: a local MCP server with one tool, `read_post`, and a skill that
tells Claude how to act on each status. Both run from files bundled in the plugin, so nothing is installed at run
time, and the X token is a masked plugin setting. The repository is its own marketplace (private for now, so you need read access and git
credentials for GitHub):

```
/plugin marketplace add Mora-AI-Content-Studio/threadreceipt
/plugin install threadreceipt@threadreceipt
```

Setup, permissions, updates and the plugin evals: `plugins/threadreceipt/README.md`.

## Output

Markdown starts with YAML frontmatter (`status`, `reasons`, `source_url` and so on), then a plain-language status
block, then each post: author, time and permalink, with the post text as a blockquote. Post text can't add headings
or fake a status line. JSON is the same result as a typed object (`schemaVersion: 1`).

## Website

`apps/web` is a Next.js page: paste a link, see the status, copy or download Markdown or JSON. It also serves a remote
MCP endpoint, `/api/mcp`, with one tool, `read_post`. Live conversion runs only with a key, a spend budget and a
per-visitor limit set; otherwise the page converts synthetic samples.

## How it was checked

`pnpm test` (375 tests, including a property test over 500 generated reply graphs), `pnpm eval:offline` (65
synthetic cases, 0 false completes) and `pnpm e2e` (108 Playwright
checks at desktop and phone sizes, including WCAG 2.2 AA with axe in both themes). The cases are synthetic and
written by the same team as the code, so they show the rules are implemented, not how often real results are
complete. A live audit of 15 real posts (`audit/live-audit.md`) found no false completes.

A side-by-side eval on recorded failures (`docs/eval-report.md`, `pnpm eval:honesty`) compares it with
heyjello/x-to-markdown, the other open-source tool on the official X API: on single posts and articles,
threadreceipt flagged all 10 incomplete cases where heyjello missed 4. On threads threadreceipt never claims
completeness, by rule. Tools with their own status receipts were not tested. See `docs/STATUS.md`.

## Licence

MIT (`LICENSE`). X content stays under X's terms; the licence covers this project's code only.

The banner is Box Office (1893) by Félix Vallotton, recoloured in two inks, from the [Art Institute of Chicago](https://www.artic.edu/artworks/52819)
(public domain, CC0).

