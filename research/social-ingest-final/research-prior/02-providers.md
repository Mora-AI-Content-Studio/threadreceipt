# Retrieval providers, libraries, and plugins

## Separate the jobs
1. **Retrieval**: authorized access to the actual source content (hard part).
2. **Normalization**: canonical article/post/thread representation; validate provider responses.
3. **Rendering**: Markdown, JSON and optional media references. Deterministic by default.
4. **Agent integration**: skill, CLI, SDK, MCP. These don't grant data access.
5. **Optional inference**: summaries, image descriptions or Q&A; explicitly separate from source transcript.

## Candidate provider map
| Candidate | Documented capability | Credential/operations | What to establish in a spike |
|---|---|---|---|
| Official X API [S05–S08] | Resource lookup, fields, conversation relationships and search | User/app credentials and usage billing | Article body blocks and embeds, older thread search access, permissions for export/use; reliable baseline only where permitted |
| FxEmbed/FxTwitter [S09] | Post and unrolled-thread operations are listed; Article-related endpoints exist | Public upstream; license/terms and operational limits need review | Exact article representation and continuation coverage; service availability and permission for downstream access; not guaranteed free infrastructure |
| Jina Reader [S10–S12] | URL prefix reader, key for additional quota, configurable content format, MCP interface | Anonymous access subject to limits; optional Jina key | Full long-form body vs shell/snippet; rich blocks, URL resolution, error envelopes. General web provider, not proven X-specific |
| Firecrawl [S13–S15] | Scrape rendered pages into Markdown/HTML, tools and MCP, browser interaction | Hosted API key/limits; self-hosted capabilities differ | X content coverage and missing structures; compare provider responses vs dedicated APIs. Check current cloud/self-host license and feature parity |
| Context.dev [S16] | Web scraping/search with Markdown, keyed production endpoints | API key and credit model | Existing x-md adapter suggests relevant route, but no measured X coverage or pricing comparison yet |
| Exa Contents [S17] | Known URLs to content and metadata; search/highlights also available | API key; live/cache options to investigate | Useful general reader baseline; test X coverage; do not mistake indexed snippets for full text |
| Tavily Extract [S18] | Extract raw content; MCP extraction interface | API key/credits | General fallback comparator; not necessary if it fails fidelity threshold |
| Apify Actor [S19] | X Article Markdown actor reports FxTwitter dependency | API token, actor-specific charges | Duplicates an upstream dependency, inspect actor license/rights/SLA; not independent fallback by default |
| Local import | User-supplied HTML, JSON or text | No third-party provider key | Strong privacy and fixture path; clearly distinguish original source verification from user-supplied material |

**Recommended first test:** official X API (subject to approval), Jina, Firecrawl, one X-specific candidate (FxEmbed only if authorized), plus manual import. Do not add every provider just to advertise a large integration catalog. Context.dev, Exa and Tavily are second-wave benchmarks if initial data justify them.

### Jina-specific discovery
The Jina homepage advertises `r.jina.ai` for reading, `s.jina.ai` for search and `mcp.jina.ai` for agent access [S10]. The Reader repository describes formatting and authenticated quotas [S11]. A documented key can improve rate limits and available features, but does not guarantee X access. A community twitter-reader skill explicitly checks for a Markdown body indicator rather than accepting every Jina response [S12]. Treat that as useful evidence for validation, not a robust universal classifier. The proposed tool can expose a configurable Jina adapter without requiring the user to sign up for our app. Local execution keeps the key out of our service, though Jina itself receives the URL. If an installed Jina MCP already solves the job, use it instead of duplicating it; a skill can teach the host how to inspect its output. If it returns only a login wall, stop with a clear error or offer an authorized alternative; do not attempt circumvention.

### Firecrawl-specific discovery
Firecrawl's documented scrape API yields Markdown/HTML and its own MCP is already available [S13–S15]. Use its raw content mode rather than an AI-extracted schema when fidelity matters. Compare response metadata and original HTML to ensure the output represents the requested source. Investigate the CLI/skill for local installation as a baseline. Consider self-hosting only if legal, operational and feature requirements justify it. Do not assume self-hosting avoids upstream charges or content restrictions.

### Existing agent integrations
| Surface | Reuse vs build |
|---|---|
| Jina MCP | Already exposes reader/search; test if sufficient with a portable skill |
| Firecrawl MCP / CLI | Already exposes web scrape/search; use as baseline, optionally as host-supplied tool |
| X-specific skill | heyjello's official-API skill is an exact BYOK comparator [S20] |
| Local CLI | Shared deterministic library; easiest provider-key isolation and portability |
| MCP server | Implement only if clients benefit from standardized tool schemas; official TypeScript SDK or Vercel adapter [S26–S27] |
| Browser extension | Local import from user-selected permitted content; permission/minimal data review; avoid session-cookie export |
| Agent Skill | Small instructions wrapper around CLI or existing tool; no new API necessarily [S28] |

### Parsing dependencies to consider
Defuddle [S21] handles main-content extraction and Markdown conversion for ordinary HTML. Mozilla Readability + Turndown is a modular alternative; these do not reconstruct X structured articles or conversations by themselves. The Xtracticle shared converter and thieung/defuddle are reference points [S03, S22]. Prefer native structured source blocks where licensed/available; preserve unknown block types explicitly. Use a schema validator (e.g., Zod), Markdown AST/GFM tooling (remark ecosystem candidate), and HTML sanitization. Compare library footprint, edge/node runtime support, maintenance, test coverage and licenses before adoption. No reason to implement generic HTML parsing from scratch.

### Provider agreement checklist
Record provider's allowed uses, content storage/export/redistribution, agent inference versus training, credential delegation, public/demo use, rate limits, cost, deletion requirements and license. Key ownership is not a grant of content rights. An upstream can change pricing or revoke access. Do not rely on credential/session sharing, scraping private content, bypassing authentication, or retrying denied requests through another provider to defeat restrictions. Check X rules and applicable contracts [S07–S08].
