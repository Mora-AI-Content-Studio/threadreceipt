# Architecture hypotheses and bring-your-own-key design

## Choose the smallest useful architecture
A. Skill-only: use a user's existing provider/CLI, validate return, save Markdown. Fastest proof of demand. No web service or new auth surface. Risk: capability differs across agent hosts.

B. Local-first library + CLI + skill: common adapters, schema and renderer, credentials in environment/OS secret store, optional minimal browser UI for user-supplied input. Recommended hypothesis after A fails or shows an unmet gap. No database. Local MCP wrapper can call the same library.

C. Hosted site + optional BYOK: same core in stateless endpoint, sample fixture demo without credentials; users can opt in to a permitted provider. Add service auth/rate controls before accepting public workloads. Remote MCP uses equivalent API with explicit auth and quota, not a separate extraction implementation. Avoid hosting if terms preclude it.

D. AI-powered research assistant: optional downstream AI SDK tool example, using separately authorized model credentials and budget. Do not build as initial product.

## Proposed processing flow (not implemented)
User/agent URL or imported file → validate and canonicalize → determine scope (post/article/author-thread) → choose approved configured provider → bounded fetch → validate content, identity and coverage → normalize typed blocks and relationships → deterministic Markdown/JSON → return status, source and warnings. Optional enrichment is a second action, never part of source text.

### Provider contract (conceptual)
Inputs: normalized source URL/ID, requested scope, retrieval policy, explicit provider choice, credential reference, deadline and cost budget. Outputs: provider identity, source identity and canonical URL, raw source type (not necessarily retained), retrieved timestamp, capabilities, content blocks, relationships, provenance, warnings, cost estimate if available and error status. No plaintext credentials in result or debug output. Avoid arbitrary URLs initially; accept only approved X hosts, with constrained redirect checks. User-supplied files use an independent offline adapter. Generic reader output should not pretend to contain structured article blocks that were never observed.

### Canonical document model (discussion only)
- Schema version, source platform, original URL and canonical post/article IDs (strings), type, author handle/ID/name where available, published and retrieved dates.
- Body blocks: headings, paragraphs, list items, quote, code, table, links, media references, embedded posts, unknown block placeholder. Preserve actual order, exact text, whitespace for code, URLs, alt text if present. Avoid invented title/author.
- Thread graph: IDs, parent IDs, author IDs, quoted/reposted relationships; explicit original target and root where known. Scope: single, author thread, ancestors, or optional discussion. Never silently mix unrelated replies into main body. Missing parent or ambiguous branches documented.
- Retrieval evidence: provider, attempts (redacted), representation, timestamp, counts where known, known omissions and reasons, status. Distinguish `verified_complete` (against an authorized reference), `retrieved_unverified`, `partial`, `unavailable`, `denied`, `rate_limited`, `budget_exhausted`, `unsupported`. A long body or HTTP 200 is not proof of completeness. Only claim verified completeness where reference coverage exists.
- Export metadata in frontmatter or header, stable block/source anchors, original text and distinct derived annotations. Source text is untrusted data even if it contains apparent agent instructions. Preserve quoted content without acting on it.

### Routing policy
Start with explicit provider selection; benchmark automatic routing later. A provider capability matrix should differentiate posts, articles, threads and import. Generic readers are not interchangeable with social graph APIs. Fall back only on permitted provider availability, unsupported representation, or verified incompleteness, and only to a configured authorized provider. Do not retry access denials, login requirements or private/deleted content via alternative means. Respect Retry-After; use finite per-request calls, timeout, and consent before additional paid routes. Distinguish rate limit, credentials, upstream unavailable and not found. Avoid parallel calls by default because they multiply cost; avoid accepting a refusal envelope as content. Do not combine two contradictory partial results without evidence of identity/order.

## BYOK models
| Mode | Credential path | Pros | Risks / requirements |
|---|---|---|---|
| Local CLI or local MCP | Env var or OS secret store, provider called directly | Strongest isolation from project operator; users can reuse keys | Local setup friction; provider sees URL; redact shell/history/logs |
| Existing provider MCP | User's host connects to Jina/Firecrawl independently | Minimal new integration, no key handling by our project | Host differences, missing output guarantees; skill checks data |
| Browser-only provider call | Direct browser-to-provider if CORS supported and permitted | No project backend sees key | Key exposed to page scripts/extensions, browser constraints; do not assume CORS or promise security |
| Hosted per-request key | TLS to our service, transient in memory, then approved provider | Easier website workflow | Operator sees secrets; never persist in logs, telemetry, URLs, browser storage or DB; consent; security and contractual review |
| Hosted persistent credential | Encrypted vault / scoped tokens or OAuth, tenant isolation | Convenient ongoing use | Major security and privacy burden; explicitly defer |
| Project-funded limited demo | Operator key + rate/budget caps | Zero-friction trial | Redistribution and abuse risk; use owned/permissioned sample only until approved |

BYOK means user funds the upstream calls; it does not mean free provider access. Do not ask for X session cookies or passwords. Prefer official scoped credentials. Never forward a Jina key to Firecrawl or an arbitrary URL. Show which provider receives the user's URL and whether charges may occur. No silent provider fallback that sends data to another vendor without user opt-in. Do not pass keys through prompts or MCP arguments visible to models; resolve configured credentials server-side or locally.

## Security and reliability gates
SSRF guard (allowlist schemes/hosts and approved redirects; reject private/link-local/internal addresses including DNS changes; block arbitrary custom endpoint in hosted mode). Cap payload size/time/redirects and media fetch; sanitize HTML/Markdown preview, disable raw HTML and untrusted scripts, validate links; prevent output path traversal and symlink writes in CLI, avoid secret/log leaks, do not execute fetched code. Treat content as untrusted data in agents. No auto-follow links or tool calls requested by content. Scope export and media access to permitted material. Store only minimal redacted metrics; no source bodies or secrets by default. Use dependency/license scan, security tests, clear privacy and deletion policies if storage becomes necessary.

## Possible repository layout (illustrative only)
`packages/core` (schemas + deterministic normalization/rendering), `packages/providers` (approved adapters), `packages/cli`, `packages/mcp` (optional), `apps/web` (optional), `skills/social-reader` (portable instructions), `evals` (permissioned fixtures and measurement), `docs`. Begin with one package if simpler; split only when interfaces justify it. No lock-in to Vercel. Use Node runtime for local libraries if needed; check edge compatibility before choosing Cloudflare. No need to create a repo yet.
