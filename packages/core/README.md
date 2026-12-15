# threadreceipt

Turns an X (Twitter) post or thread into Markdown or JSON for an agent, and says whether the result is the whole source.

```bash
npx threadreceipt https://x.com/user/status/123            # no account: read through FxTwitter
export X_BEARER_TOKEN=...   # optional: an official X API bearer token, as the fallback
npx threadreceipt https://x.com/user/status/123 --thread --json -o thread.json
```

Every result has a status:

| Status | Meaning | Exit code |
|---|---|---|
| `complete` | Everything in scope was retrieved from X itself (single posts read with a token only) | 0 |
| `partial` | Something is known to be missing; the reasons say what | 3 |
| `unknown` | It may be whole, but there's no way to check: read through FxTwitter, or a thread (X search can miss posts) | 3 |
| `unavailable` | Nothing was retrieved (deleted, protected, rate limited, bad key) | 4 |
| `user_supplied` | Text pasted with `--text`, not checked against X | 3 |

`threadreceipt --reasons` lists every reason. Post text is quoted word for word as a blockquote, so it can't add
headings or fake a status line. Images and video come as links to X's own media hosts, with alt text. Without a token
it reads public posts through [FxTwitter](https://github.com/FxEmbed/FxEmbed), a free open-source reader of X, and
says so, threads included; with `X_BEARER_TOKEN` set, X itself is asked when FxTwitter can't find a post or return a
thread (at most eight requests). `--source x` uses only the official API; `--source fxtwitter` never calls X. Never cookies or logins.

MCP server: `threadreceipt-mcp`, in this package, serves one tool, `read_post`, over stdio:

```bash
claude mcp add threadreceipt -- npx -y -p threadreceipt threadreceipt-mcp
```

Add `-e X_BEARER_TOKEN=...` for the official API as the fallback. Or use the hosted server at `https://threadreceipt.com/api/mcp`, or see
[threadreceipt.com/llms.txt](https://threadreceipt.com/llms.txt) for the link swap.

As a library:

```ts
import { ingest, pickSources, render } from 'threadreceipt'

// FxTwitter first, threads included; with a token, the official X API as the fallback.
const { source, fallback } = pickSources({ token: process.env.X_BEARER_TOKEN })
const result = await ingest({ url }, { source, fallback, scope: 'post' })
console.log(result.status, result.reasons)
console.log(render(result, 'markdown'))
```

Node 22.12 or later. MIT. Source, the agent skill and the evals: https://github.com/Mora-AI-Content-Studio/threadreceipt
