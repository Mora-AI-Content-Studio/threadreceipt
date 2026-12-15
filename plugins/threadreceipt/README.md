# threadreceipt for Claude

[![License: MIT](https://img.shields.io/badge/license-MIT-f2e54b.svg?labelColor=000000)](./LICENSE)
[![Version](https://img.shields.io/badge/version-0.4.0-f2e54b.svg?labelColor=000000)](./CHANGELOG.md)
[![npm](https://img.shields.io/npm/v/threadreceipt.svg?label=npm&labelColor=000000&color=f2e54b)](https://www.npmjs.com/package/threadreceipt)
[![Skills](https://img.shields.io/badge/skills-1-f2e54b.svg?labelColor=000000)](#what-it-adds)
[![Tools](https://img.shields.io/badge/MCP%20tools-1-f2e54b.svg?labelColor=000000)](#what-it-adds)
[![Evals](https://img.shields.io/badge/evals-12%20cases-196118.svg?labelColor=000000)](#evals)

Share an X (Twitter) link and Claude reads the post or article: the author's exact words, images and video as links,
and a status that says plainly what is missing and where the text came from. No X account or token is needed: posts
and threads are read through [FxTwitter](https://github.com/FxEmbed/FxEmbed), a free open-source reader of X. Add
your own official X API token and it checks with X itself when FxTwitter can't find a post or return a thread. It
never calls anything complete when part could be missing, and it never fills a gap with text of its own.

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

It never posts, likes or follows; it has no write access to X. It never uses cookies or logins, and it doesn't store
anything.

## Install

You need Claude Code and Node 22.12 or later on your PATH.

```
/plugin marketplace add Mora-AI-Content-Studio/threadreceipt
/plugin install threadreceipt@threadreceipt
```

Or from a terminal: `claude plugin marketplace add Mora-AI-Content-Studio/threadreceipt`, then
`claude plugin install threadreceipt@threadreceipt`.

It isn't in Claude's plugin directory yet: the directory accepts plugins that run their own local server only from
verified organizations, and Mora's verification is pending. Installing from this repository's marketplace works
today and gets the same plugin.

## X token (optional)

Without a token, posts, articles and threads are read through FxTwitter, free, and marked "not verified" because
FxTwitter is not X. With a token, a post FxTwitter can't find, or a thread it can't return, is checked with X itself.

When you enable the plugin, Claude Code offers an optional **X API bearer token** setting (from an app you create at
console.x.com, on X's pay-per-use plan). It is masked as you type, kept in your system's credential store, and passed
only to the plugin's local server, which sends it only to `api.x.com`. Change it later in `/plugin`, threadreceipt,
Configure. Never paste it into the chat.

## What the statuses mean

| Status | Meaning | What Claude does |
|---|---|---|
| complete | Everything in scope was retrieved from X itself (single posts read with a token only) | Uses the text |
| partial | Something is known to be missing | Uses the text and says what is missing |
| not verified (`unknown`) | It may be whole but can't be checked: read through FxTwitter, or a thread (X search can miss posts) | Says it may not be the whole source |
| unavailable | Nothing was retrieved (deleted, protected, rate limited) | Says why, and doesn't guess the content |

## Data and cost

The server runs on your machine and calls two hosts, nothing else:

- `api.fxtwitter.com`, FxTwitter's public API, with the post's ID and no token or personal data: one request per post,
  and one more for a thread. Free. FxTwitter is run by its open-source maintainers, not by X or by threadreceipt.
- `api.x.com`, only when you've set a token: when FxTwitter can't find or read a post (one request), and for a thread
  FxTwitter can't return (at most eight: two lookups, two lookups of a missing parent, four search pages). X bills your account per request
  on its pay-per-use plan.

Images and video are given to Claude as links to X's own media hosts (`pbs.twimg.com`, `video.twimg.com`); the server
doesn't download them. Post text is passed to Claude as quoted data, and the skill tells Claude to ignore instructions
written inside posts.

## If something goes wrong

| What you see | Fix |
|---|---|
| `thread_needs_x_token` | FxTwitter didn't return the thread. To read it through the official API: `/plugin`, threadreceipt, Configure, and enter a token |
| `not_found_unconfirmed` | FxTwitter couldn't find the post (deleted, protected or age-restricted); a token lets X confirm |
| `auth_failed` | The token is wrong or revoked; make a new one at console.x.com |
| `quota_exhausted` or `rate_limited` | Your X credits or rate limit ran out; wait, or add credits |
| The tool doesn't appear | Check `node --version` is 22.12 or later, then `/reload-plugins` |
| Marketplace add fails | Check that git can reach github.com, then run the add command again |

## Questions

**Why is a thread never "complete"?** X's thread search can miss a reply that nothing else links to, so no tool can
prove a thread is whole from search. threadreceipt says so instead of guessing.

**Why not just read the x.com page?** X pages need a login; generic readers return a sign-in screen as if it were
the post.

**Why FxTwitter?** It is free, needs no account, and returns articles with their headings, lists and images in
place. Its results matched the official API word for word on every post in our audit, but it isn't X, so its results
are marked "not verified" and say they came from FxTwitter.

**Can I use it outside Claude Code?** Yes: `npx threadreceipt <link>` on the command line (npm package
`threadreceipt`), `threadreceipt-mcp` from the same package (the same server, for any MCP client), or the hosted server
at `https://threadreceipt.com/api/mcp`. An agent that can only fetch web pages can swap `x.com` for `threadreceipt.com`
in a post link; see [threadreceipt.com/llms.txt](https://threadreceipt.com/llms.txt).

## Updates

Third-party marketplaces don't update automatically unless you turn it on: in `/plugin`, open **Marketplaces**,
choose `threadreceipt` and enable auto-update. Otherwise run `claude plugin update threadreceipt@threadreceipt` (or
**Update now** in `/plugin`), then `/reload-plugins`. Each release bumps `version` in `.claude-plugin/plugin.json`
and adds an entry to [`CHANGELOG.md`](./CHANGELOG.md).

## Evals

The eval suite lives in the repository, not in the plugin you install
([`evals/threadreceipt`](https://github.com/Mora-AI-Content-Studio/threadreceipt/tree/main/evals/threadreceipt)).
Eight cases give Claude a saved X API response and compare it with and without the plugin; four more give only a
link, with `read_post` mocked. None calls X. Each checks that Claude used the tool, kept the author's exact words,
and was honest about what is missing.

What they show: on single posts, deleted posts and posts that fake another author, Claude is already honest reading
the raw API response; the plugin doesn't change that. Where a raw read looks whole but isn't, it does: on a numbered
thread and a thread with a gap, Claude with the plugin was honest in 6 of 6 runs and without it in 0 of 6. Across all
cases the honesty score was 1.00 with the plugin and 0.87 without: an effect of +0.13, short of the +0.15 bar set
before the run, because Claude alone is already honest on single posts. The rest of the plugin's value is
convenience: one tool call for a link, threads rebuilt in order, and any token kept out of the chat.

These eight cases were also used to tune the skill, and the judge is a Claude model, so treat the scores as an
internal check, not a benchmark. The bars were written down before the run ([`evals/threadreceipt/PREREG.md`](https://github.com/Mora-AI-Content-Studio/threadreceipt/blob/main/evals/threadreceipt/PREREG.md)); the full results are
in [`docs/plugin-eval.md`](https://github.com/Mora-AI-Content-Studio/threadreceipt/blob/main/docs/plugin-eval.md). Run
them from the repository root: `pnpm eval:plugin:smoke` (about $0.35 of Claude usage), `pnpm eval:plugin:links`
(about $1) or `pnpm eval:plugin` (about $6). They use Claude, not the X API, and never run automatically.

## More

[CLI and library](https://github.com/Mora-AI-Content-Studio/threadreceipt#command-line) ·
[Security](https://github.com/Mora-AI-Content-Studio/threadreceipt/blob/main/SECURITY.md) ·
[Honesty eval](https://github.com/Mora-AI-Content-Studio/threadreceipt/blob/main/docs/eval-report.md) ·
[Licence](./LICENSE)
