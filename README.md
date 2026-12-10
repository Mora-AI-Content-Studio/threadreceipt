# threadreceipt

Turns an X post or thread into Markdown or JSON for an agent, and says whether the result is the whole source.

Most X-to-Markdown tools return whatever they get: when a thread search fails or an article comes back as a preview,
the output looks the same as a full one. This tool labels every result as one of:

- **complete**: everything in scope was retrieved;
- **partial**: something is known to be missing, and the result says what;
- **not verified** (`unknown`): it may be whole, but there's no way to check, for example the end of a thread;
- **unavailable**: nothing was retrieved, with the reason (deleted, protected, rate limited);
- **pasted text** (`user_supplied`): text the user pasted, not checked against X.

It reads X only through the official X API, with your own key. It never uses session cookies or unofficial
endpoints.

> Status: local preview. Not published to npm, not deployed. The site converts synthetic samples only.

## Command line

The CLI runs on Node 22.12 or later; development (tests, evals, fixture scripts) needs Node 22.18 or later. Converting
real posts needs an X API bearer token. The package isn't published, so run it from a built clone:

```bash
pnpm install && pnpm build
export X_BEARER_TOKEN=...            # official X API token; read from the environment only
node packages/core/dist/cli.js https://x.com/user/status/123
node packages/core/dist/cli.js https://x.com/user/status/123 --thread --json -o post.json
```

Exit codes: 0 complete, 3 partial, not verified or pasted, 4 unavailable, 2 bad input, 1 internal error.
`--reasons` lists every reason code. `--import file.json` reads a saved response instead of calling X: either the raw
JSON from `GET /2/tweets/:id`, or a recording (`{ "lookups": { "<id>": { "status": 200, "body": ... } },
"conversation": ... }`) that can include a thread search. Imported results are never marked complete.

## Agent skill

`skills/threadreceipt/SKILL.md` tells Claude Code and similar agents to call the CLI for X links and how to act on
each status. In Claude Code, install it as a plugin (the repository is private for now, so this needs access to it):

```
/plugin install threadreceipt --marketplace Mora-AI-Content-Studio/threadreceipt
```

## Output

Markdown starts with YAML frontmatter (`status`, `reasons`, `source_url` and so on), then a plain-language status
block, then each post: author, time and permalink, with the post text as a blockquote. Post text can't add headings
or fake a status line. JSON is the same result as a typed object (`schemaVersion: 1`).

## Website

`apps/web` is a Next.js page: paste a link, see the status, copy or download Markdown or JSON. This preview has no
live X access, so it converts synthetic samples and explains that for any other link.

## How it was checked

`pnpm test` (304 tests), `pnpm eval:offline` (51 synthetic cases, 0 false completes) and `pnpm e2e` (82 Playwright
checks at desktop and phone sizes, including WCAG 2.2 AA with axe in both themes). The cases are synthetic and
written by the same team as the code, so they show the rules are implemented, not how often real results are
complete. See `docs/STATUS.md`.

## Licence

Not chosen yet. X content stays under X's terms; this project's licence will cover code only.
