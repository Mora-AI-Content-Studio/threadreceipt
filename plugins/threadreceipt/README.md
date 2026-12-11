# threadreceipt plugin for Claude Code

Lets Claude read an X (Twitter) post, thread or article link as Markdown with the author's exact words and a status
that says what is missing. Claude runs the `threadreceipt` command-line tool (published on npm) instead of fetching
x.com pages, which need a login and return sign-in screens to generic readers.

The plugin is one skill, `threadreceipt` (`/threadreceipt:threadreceipt`). It adds instructions only: no hooks, no MCP
server and no code of its own.

## Install

The repository is private for now, so you need read access to `Mora-AI-Content-Studio/threadreceipt`, and git must
be able to reach GitHub without a prompt (for HTTPS, run `gh auth login` and then `gh auth setup-git` once).

```
/plugin marketplace add Mora-AI-Content-Studio/threadreceipt
/plugin install threadreceipt@threadreceipt
```

From a terminal: `claude plugin marketplace add Mora-AI-Content-Studio/threadreceipt`, then
`claude plugin install threadreceipt@threadreceipt`.

## What you need

- Node 22.12 or later (Claude runs `npx -y threadreceipt@0.1`, which downloads the package from npm on first use).
- An official X API bearer token in `X_BEARER_TOKEN`, set in your shell before you start Claude. Never paste it into
  the chat. Without a token you can save an API response and ask Claude to read it with `--import`; imported
  results are never marked complete.
- Allow the command when Claude asks, or add `Bash(npx -y threadreceipt:*)` to your allowed tools.

## Use

Share a link and ask: "What does this thread say? https://x.com/user/status/123". Claude runs the tool, reads the
status first and tells you what is missing. It quotes posts exactly and won't write a missing post or guess its
number.

| Status | Meaning |
|---|---|
| complete | Everything in scope was retrieved (single posts only) |
| partial | Something is known to be missing; Claude says what |
| unknown (Not verified) | It may be whole but can't be checked. The best a thread can get: X search can miss posts |
| unavailable | Nothing was retrieved (deleted, protected, rate limited); Claude says why and doesn't guess |

## What it fetches

Only the official X API at `api.x.com`, with your token, from your machine: one lookup per post, and for a thread
at most eight requests (X bills per request on its pay-per-use plan). No cookies, no unofficial endpoints, nothing
sent anywhere else. Post text is quoted as data: the skill tells Claude to ignore instructions written inside posts.

## Updates

Third-party marketplaces don't auto-update by default. Run `claude plugin update threadreceipt@threadreceipt` (or
**Update now** in `/plugin`), then `/reload-plugins`. Each release bumps `version` in `.claude-plugin/plugin.json`.

## Evals

`evals/` holds eight cases for `claude plugin eval` (each a user sharing an X link with a saved API response; no X
calls). See `evals/PREREG.md` for the bars and `evals/build.mjs` to regenerate the cases from the repository's
fixtures. Run from the repository root:

```bash
claude plugin eval plugins/threadreceipt --scaffold --trust-plugin --judge-model sonnet \
  --allow-tools "Bash(npx -y threadreceipt:*)" "Bash(npx:*)" "Bash(echo:*)" "WebFetch(domain:registry.npmjs.org)"
```

Each run is a billed model call (about $0.10 to $0.20 per run). Results are an internal check: the judge is a
Claude model grading Claude.

## Licence

MIT. Source, the CLI and the site: https://github.com/Mora-AI-Content-Studio/threadreceipt
