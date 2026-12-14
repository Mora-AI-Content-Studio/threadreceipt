# 0009: A link swap and Markdown docs for agents

Date: 2026-12-14. Status: accepted.

## Context

The site moved to threadreceipt.com. An agent that can only fetch URLs (a web-fetch tool, not an MCP client) had no
way to convert a post, and nothing on the site told an agent how to use it. Other converters this audience knows
(gitingest, tweet.md) work by swapping the host in a link.

## Decision

- **Link swap, a fifth transport.** `GET /<handle>/status/<id>` (trailing parts such as `/photo/1` ignored) and
  `GET /i/...` rebuild the x.com link and call `convertUrl` with the same `liveGate` as the page and `/api/mcp`. No
  conversion logic lives in the route (`lib/link-swap.ts`). Markdown by default (`text/plain` for browsers, so it shows
  instead of downloading), `?format=json`, `?thread=1`, and the status in `X-Threadreceipt-Status`. Errors map to
  400, 429, 502 or 503 with a plain sentence that names the MCP server and the CLI.
- **Its own switch.** Samples always convert. Other posts reach X only when `LIVE_LINK_SWAP=on` as well as
  `LIVE_CONVERSION=on`, because a fetchable URL is a new way to spend the shared budget. Off by default. HEAD requests
  and loads from inside another page (`Sec-Fetch-Dest` other than `document` or `empty`, or `Sec-Fetch-Mode: no-cors`,
  as for an `<img>` pointing here) answer from the samples only, so link checkers and embeds can't spend.
- **Never indexed, never cached.** `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store`.
  `robots.txt` disallows `/*/status/` and `/i/` for every crawler, and allows them for fetchers acting for a person
  (`Claude-User`, `ChatGPT-User`, `Perplexity-User`), since Anthropic says its fetcher honours robots.txt. Search
  crawlers following a shared swap link would otherwise spend the budget.
- **Docs for agents, generated.** `/llms.txt` (llmstxt.org format) and `/index.md` are built per request from the same
  constants as the page (`SITE_DESCRIPTION`, `STATUS_VIEW`, `REASONS`, `NEVER`), so they can't drift from it, and they
  say the swap is live only when `liveConfigured` agrees. `/` with
  `Accept: text/markdown` is rewritten to `/index.md`, which sends a canonical `Link` header to `/`. Neither is in the
  sitemap.
- **Host.** `NEXT_PUBLIC_SITE_URL` defaults to `https://threadreceipt.com`. `SITE_REDIRECT_HOSTS` lists hosts that
  308 to it (the old vercel.app address, www). `/api/mcp` is excluded, so MCP clients set up with the old address keep
  working without following a redirect on POST.

## Consequences

- The swap path is public and guessable, so with the switch on, any client can spend from the shared monthly and
  daily caps, five conversions a minute per address. The caps, not the robots file, are the limit.
- `[handle]` is a top-level dynamic segment. It matches only `/<x>/status/<y>`, so other unknown paths still 404, but a
  future top-level route named like a handle must be a static segment (static wins).
- No `.well-known` MCP server card: the proposals (SEP-2127, IETF drafts) disagree on the path. Revisit when one is
  adopted.
