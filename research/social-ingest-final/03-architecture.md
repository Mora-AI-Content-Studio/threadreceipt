# Architecture decision space and framework bones

## Framework recommendation, pending audit
Start with plain TypeScript + pnpm workspace and a minimal Next.js App Router UI, Node runtime. Use official create-next-app and the route-handler/testing examples [R09–R11]. Keep the core platform-neutral; Next/Vercel is a delivery adapter, not the domain layer. For a hosted MCP route, use Vercel's MIT `mcp-for-next.js` template as reference: its currently inspected README uses mcp-handler 2, MCP TS SDK v2, stateless route and client test [R07–R08]. Verify package versions/host compatibility before installing. Do not automatically transplant a second Next app, Supabase, auth, Stripe or persistent Redis. Turborepo basic starter is an option only when package graph/build caching justifies it [R12]; plain pnpm likely sufficient. No full chatbot/RAG starter: these bring persistence and model state that extraction doesn't require.

| Starter / pattern | Decision | Why |
|---|---|---|
| Next.js create-next-app, route handlers, Vitest & Playwright | First choice for web shell | Minimal, deployment portable, easy isolated tests |
| Vercel mcp-for-next.js / mcp-handler | Reuse route pattern if remote MCP gate passes | Verified README describes stateless HTTP and sample client; local MCP remains SDK/stdin-out separate |
| MCP Apps Next.js Starter | Defer | Embedded MCP UI is not needed for initial text tool |
| AI SDK Call Tools / Multi-step / MCP Tools | Reference for downstream consumer/eval harness only | Tool execution and client integration, not content retrieval itself |
| AI SDK structured output / token usage / telemetry | Optional model-only research | Helps measure downstream agent comprehension; never replace source with generated text |
| AI SDK Chatbot / eve / RAG / SQL templates | Reject for core | User wants a link converter, not a conversation or persistence system |
| Vercel Workflow SDK | Defer until long-running recoverable multi-step workloads actually required | A bounded request and timeout likely enough |
| Browser/agent computer-use templates | Not core | Expensive, fragile, rights/security risks |

The current AI SDK recipe index was screened again [R13]; earlier research includes full triage of the 25 listed recipe entries. Do not assume v6/v7 interfaces; inspect package version and bundled docs. For optional LLM summarization or semantic grading only, use version-matched AI SDK APIs, model/key explicit and separate; no need to route deterministic extraction through a model gateway.

## Candidate package boundaries (not fixed)
```
apps/web/                    # Next App Router; UI + route handlers only
packages/core/               # URL identity, types, normalized blocks, validation, renderer
packages/providers/          # adapter registry; authorized API and local import first
packages/cli/                # local BYOK, stdout/file export, stable exit codes
packages/mcp/                # optional thin local stdio wrapper, no provider duplication
skills/social-ingest/        # portable instructions; existing CLI not a second implementation
fixtures/                   # synthetic/permissioned, manifests with rights
 evals/                     # deterministic scorer, downstream eval if approved
 tests/                     # parity, adversarial and e2e
 docs/adr/                  # decisions, source audit, license, threat model
```
Avoid unnecessary separate packages: co-locate providers in core initially if easier; split only for runtime/credential boundary or public package API. No empty directories or abstractions for speculative features. Keep one renderer and one contract. Design import paths so CLI works without Next or browser and tests can run offline.

## Request flow
1. Parse and canonicalize allowed X/Twitter URL or authorized local input; reject malformed, unsupported, unsafe target, userinfo, arbitrary hosts. Distinguish post, article, thread scope; no broad crawl.
2. Determine provider eligibility from user choice, capability, rights, credentials and budget. Use an explicit bounded policy. Default no silent paid or cross-provider transfer. No fallback to bypass unavailable/restricted content.
3. Retrieve with per-attempt timeout, cancellation and response/size caps. Normalize only observed data to typed blocks. Validate schema, source ID, returned kind, relationship, order, expected structural hints. Treat all external content as untrusted data.
4. Grade observed coverage and missing blocks. Return success, partial, unavailable, unauthorized, unsupported or unknown. A 200 response, long text or provider claim does not prove completeness. Never infer missing content, and never mark complete without scope-specific evidence. Separate coverage assertions from actual body.
5. Deterministically render Markdown and versioned JSON. Preserve attribution, headings, ordered lists, code fences, links, media references and per-post provenance. Keep quote and community reply scope explicit; no unbounded traversal. Use stable serialization and ensure CLI/web/MCP parity.
6. Emit redacted diagnostic event (optional/consented); record provider class, error code, latency and estimated charge, not URL/body/credentials by default. Return clear actionable recovery.

## Proposed contract
Request: source URL or local import, scope (post/article/author-thread, explicit discussion later), provider choice, output type, consent/limits. Result: schemaVersion, canonicalSource, requestedScope, observedKind, ordered source blocks with IDs and typed relationship, author attribution, retrieval timestamp, provider metadata without secrets, coverage status/evidence/missing reasons, warnings, outputs. Failures have stable machine-readable codes and retryability. Optional media is URL reference only unless user requests authorized download; no arbitrary remote fetch. Raw Markdown is untrusted source transcript, not agent instructions. Do not confuse renderer fidelity with source retrieval completeness. Exact schema follows audit; document JSON Schema and OpenAPI only when interface stabilizes.

## Provider + BYOK decision
Local-first official X API when authorized; Jina and Firecrawl optional measured readers, not X guarantees. FxEmbed/Context.dev/Exa/Tavily evaluate only if independent and permissible. Prefer direct HTTP/SDK for deterministic retrieval; existing MCP tools can serve a prototype consumer but introduce external tool schemas and auth. Do not run an autonomous tool-selection agent just to fetch a URL. Credentials scoped to each invocation/provider, never put in URL, CLI flags, logs, telemetry or response. Local env/secret store; no service-side persistence by default. Browser UI should begin with fixture demo or local import; if BYOK web approved, server-only request secret with clear disclosure, no storage, no cache, redacted logs, strict provider routing and limits. No promise that provider gets no data. Never collect X session cookies. Official X developer terms and provider contracts must be checked [prior S05–S08]. No public proxy, redistributable corpus, raw URL rewrite or remote MCP until rights, rate/abuse limits and budget approved. No credentials needed for offline fixture slice.

## Security and operability
Threats: SSRF and redirect/DNS rebinding, injection via posts/Markdown, XSS and external image leakage, secret exfiltration, path traversal, rate-limit amplification, shared cache leakage, misleading partial output, dependency supply chain. Strict URL/host checks and redirect policies, network isolation as applicable; safe Markdown without raw HTML, no auto-loading external media; never run fenced code or obey post instructions. Sanitize filenames and limit writes; test malicious fixture corpus; no default remote storage/caching. CI with lockfile, dependency audit, secret scan, offline tests and E2E. Hosted rate limit/circuit breaker/kill switch and opt-in redacted traces only after deployment gate. No platform-specific auth or infra until needed. Confirm runtime duration/response limits and client compatibility against current docs.
