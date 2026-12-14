# threadreceipt

Turns an X (Twitter) post or thread into Markdown or JSON for an agent, and says whether the result is the whole source.

```bash
export X_BEARER_TOKEN=...   # an official X API bearer token, read from the environment only
npx threadreceipt https://x.com/user/status/123
npx threadreceipt https://x.com/user/status/123 --thread --json -o thread.json
```

Every result has a status:

| Status | Meaning | Exit code |
|---|---|---|
| `complete` | Everything in scope was retrieved (single posts only) | 0 |
| `partial` | Something is known to be missing; the reasons say what | 3 |
| `unknown` | It may be whole, but there's no way to check. The best a thread can get: X search can miss posts | 3 |
| `unavailable` | Nothing was retrieved (deleted, protected, rate limited, bad key) | 4 |
| `user_supplied` | Text pasted with `--text`, not checked against X | 3 |

`threadreceipt --reasons` lists every reason. Post text is quoted word for word as a blockquote, so it can't add
headings or fake a status line. It reads X only through the official API with your key: no cookies, no unofficial
endpoints. A thread costs at most eight requests (two lookups, two lookups of a missing parent, four search pages).

MCP server: `threadreceipt-mcp`, in this package, serves one tool, `read_post`, over stdio:

```bash
claude mcp add threadreceipt -e X_BEARER_TOKEN=... -- npx -y -p threadreceipt threadreceipt-mcp
```

No token? Use the hosted server at `https://threadreceipt.com/api/mcp`, or see
[threadreceipt.com/llms.txt](https://threadreceipt.com/llms.txt) for the link swap.

As a library:

```ts
import { ingest, render, xApiSource } from 'threadreceipt'

const result = await ingest({ url }, { source: xApiSource(process.env.X_BEARER_TOKEN!), scope: 'thread' })
console.log(result.status, result.reasons)
console.log(render(result, 'markdown'))
```

Node 22.12 or later. MIT. Source, the agent skill and the evals: https://github.com/Mora-AI-Content-Studio/threadreceipt
