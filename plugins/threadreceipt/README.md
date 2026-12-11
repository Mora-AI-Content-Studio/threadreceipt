# threadreceipt for Claude

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/version-0.2.0-green.svg)](./CHANGELOG.md)
[![npm](https://img.shields.io/npm/v/threadreceipt.svg?label=npm)](https://www.npmjs.com/package/threadreceipt)
[![Skills](https://img.shields.io/badge/skills-1-blueviolet.svg)](#what-it-adds)
[![Tools](https://img.shields.io/badge/MCP%20tools-1-blueviolet.svg)](#what-it-adds)
[![Evals](https://img.shields.io/badge/evals-8%20cases-464646.svg)](#evals)

Share an X (Twitter) link and Claude reads the post, thread or article through the official X API: the author's
exact words, the thread in order, and a status that says plainly what is missing. It never calls a thread complete
when a post could be missing, and it never fills a gap with text of its own.

## What you can ask

- "What does this thread say? https://x.com/user/status/123"
- "Quote this post exactly, with its link."
- "Summarise this article and tell me what you couldn't read."
- "Is this the whole thread, or are posts missing?"
- "I saved X's API response in response.json. What does the post say?"

## What it adds

- **One MCP tool, `read_post`**, from a small local server bundled in the plugin. It takes a link, an optional
  `thread` flag and `markdown` or `json` output. Read-only.
- **One skill, `threadreceipt`**, that tells Claude to use the tool for X links, read the status before the text,
  quote posts exactly, and say what is missing instead of guessing.
- **The command-line tool, bundled**, for saved API responses (`--import`).

It never posts, likes or follows; it has no write access to X. It doesn't use cookies, logins or unofficial
endpoints, and it doesn't store anything.

## Install

You need Claude Code and Node 22.12 or later on your PATH. The repository is private for now, so you also need read
access to `Mora-AI-Content-Studio/threadreceipt`, and git must reach GitHub without a prompt (for HTTPS, run
`gh auth login` and then `gh auth setup-git` once).

```
/plugin marketplace add Mora-AI-Content-Studio/threadreceipt
/plugin install threadreceipt@threadreceipt
```

Or from a terminal: `claude plugin marketplace add Mora-AI-Content-Studio/threadreceipt`, then
`claude plugin install threadreceipt@threadreceipt`.

## Set your X token

When you enable the plugin, Claude Code asks for an **X API bearer token** (from an app you create at console.x.com,
on X's pay-per-use plan). It is masked as you type, kept in your system's credential store, and
passed only to the plugin's local server. Change it later in `/plugin`, threadreceipt, Configure. Never paste it into
the chat.

No token? Save the API response yourself and ask Claude to read the file; results from a file are never marked
complete.

## What the statuses mean

| Status | Meaning | What Claude does |
|---|---|---|
| complete | Everything in scope was retrieved (single posts only) | Uses the text |
| partial | Something is known to be missing | Uses the text and says what is missing |
| not verified (`unknown`) | It may be whole but can't be checked. The best a thread can get: X search can miss posts | Says it may not be the whole source |
| unavailable | Nothing was retrieved (deleted, protected, rate limited) | Says why, and doesn't guess the content |

## Data and cost

The server calls only `api.x.com`, from your machine, with your token: one request for a post, and at most eight for
a thread (two lookups, two lookups of a missing parent, four search pages). X bills your account per request on its
pay-per-use plan. Post text is passed to Claude as quoted data, and the skill tells Claude to ignore instructions
written inside posts.

## If something goes wrong

| What you see | Fix |
|---|---|
| "No X API token is set" | `/plugin`, threadreceipt, Configure, and enter the token |
| `auth_failed` | The token is wrong or revoked; make a new one at console.x.com |
| `quota_exhausted` or `rate_limited` | Your X credits or rate limit ran out; wait, or add credits |
| The tool doesn't appear | Check `node --version` is 22.12 or later, then `/reload-plugins` |
| Marketplace add fails | You need read access to the repository and git credentials for GitHub (see Install) |

## Questions

**Why is a thread never "complete"?** X's thread search can miss a reply that nothing else links to, so no tool can
prove a thread is whole from search. threadreceipt says so instead of guessing.

**Why not just read the x.com page?** X pages need a login; generic readers return a sign-in screen as if it were
the post.

**Can I use it outside Claude Code?** Yes: `npx threadreceipt <link>` on the command line (npm package
`threadreceipt`), or the `threadreceipt-mcp` server in any MCP client.

## Updates

Third-party marketplaces don't update automatically. Run `claude plugin update threadreceipt@threadreceipt` (or
**Update now** in `/plugin`), then `/reload-plugins`. Each release bumps `version` in `.claude-plugin/plugin.json`.

## Evals

`evals/` holds eight cases for `claude plugin eval`: each is a user sharing an X link with a saved API response (no
X calls), checked for using the tool, keeping the author's exact words, and being honest about what is missing, with
and without the plugin. Bars and decisions: `evals/PREREG.md`; latest results: `docs/plugin-eval.md` in the
repository. Run with `pnpm eval:plugin` from the repository root (about $6 of Claude usage). The judge is a Claude
model, so the results are an internal check.

## More

[CLI and library](https://github.com/Mora-AI-Content-Studio/threadreceipt#command-line) ·
[Security](https://github.com/Mora-AI-Content-Studio/threadreceipt/blob/main/SECURITY.md) ·
[Honesty eval](https://github.com/Mora-AI-Content-Studio/threadreceipt/blob/main/docs/eval-report.md) ·
[Licence](./LICENSE)
