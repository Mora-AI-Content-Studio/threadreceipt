# Vercel AI SDK resources — relevance triage

## Bottom line
A converter can be a deterministic TypeScript program; AI SDK is not a web retrieval engine. Build the extraction tool in ordinary TypeScript and expose it as a tool/MCP server if necessary. Use AI SDK for optional research workflows, agent demos and evaluation of downstream question answering. The live docs examined label themselves v7 [S30–S31], while older examples and some templates use earlier SDK concepts. Verify installed version, official versioned docs and API signatures before using any sample. Do not rely on prior examples or freeze a version now.

## Recipe catalog screening
The Next.js recipe index [S32] returned the following 25 visible entries. This table is an index-level relevance review, not a line-by-line audit of every linked implementation. Individual priority links were opened where available. The screenshot also shows guides for computer use, Slackbot and three model providers; the index fetch exposed only its first two guide cards. Other frameworks' filters and hidden guide cards were not exhaustively crawled.

| Catalog item | Decision | Rationale |
|---|---|---|
| RAG Agent | Later | Only if indexing a permitted document collection becomes a real need |
| Multi-Modal Agent | Later | Optional media inspection separate from source export |
| Natural Language Postgres | Skip | No DB or natural language SQL requirement |
| Generate Text | Optional | Downstream answer quality evaluation, not verbatim converter |
| Generate Text with Chat Prompt | Skip | No chat interface for launch |
| Generate Image with Chat Prompt | Skip | Unrelated |
| Stream Text | Optional | Research demo only |
| Stream Text with Chat Prompt | Skip | Chat not necessary |
| Stream Text with Image Prompt | Later | Image understanding, labeled derived content |
| Chat with PDFs | Skip | Not current source format |
| streamText Multi-Step Cookbook | Optional | Demonstrate research across multiple tool calls |
| Markdown Chatbot with Streamdown | Optional | Learn preview rendering; use static Markdown renderer for non-streaming source output |
| Generate Object | Optional | Schema-validated inferred fields only; check version-specific structured output docs |
| Generate Object with File Prompt | Later | Potential import/enrichment workflow |
| Stream Object | Optional | Structured model-generated output only; no need for deterministic parser |
| Call Tools [S33] | High | Wrap shared extractor in AI SDK tool for optional agent example |
| Call Tools in Multiple Steps [S34] | Medium | Useful for research over several documents; not required for provider fallback |
| MCP Tools [S35] | High | Demonstrates consuming existing MCP tools, not serving an MCP endpoint |
| Share useChat State Across Components | Skip | No conversation UI |
| Human-in-the-Loop [S36] | Medium | Approval before paid provider or third-party data routing in optional agent |
| Connect a WebMCP Shopping Cart | Skip | Irrelevant to source retrieval |
| Track Agent Token Usage [S37] | Medium | Downstream evaluation; extraction API spend separately |
| Send Custom Body from useChat | Skip | No chat transport needed; never use chat content to transmit API keys |
| Streaming with Custom Format [S38] | Medium | Progress events for longer jobs; direct recipe URL inaccessible; older cookbook page found |
| Render Visual Interface in Chat | Later | Optional MCP app / agent result display |
| Caching Middleware [S39] | Low | Model-response middleware differs from provider data caching; only cache when rights permit |

Guide triage from screenshot: computer-use agent only if approved browser interaction is needed (not a bypass fallback); Slackbot not relevant; model-provider guides only useful for optional inference/evals. SQL and RAG as above. The full guide index and individual unprioritized recipes remain follow-up reading.

## Template catalog screening [S40]
| Template(s) | Decision | What to borrow |
|---|---|---|
| Chatbot Starter, eve Chat, Multi-Modal Chat | Avoid as base | Too much session persistence/chat; optionally inspect components |
| Internal Knowledge Base (RAG) | Later | Retrieval over licensed saved documents, middleware patterns |
| Semantic Image Search, Natural Language PostgreSQL | Skip | Not current use case |
| Feature Flags | Optional | Provider rollout; plain config enough initially |
| Chatbot with Telemetry | Borrow selectively | Trace stages and redact source/keys; no chat needed |
| Structured Object Streaming, Multi-Step Tools | Optional | Agent demo only, verify versions |
| Next.js OpenAI Starter | Not default | Minimal Next.js is a better starting point; model provider optional |
| Nuxt, SvelteKit, Solid OpenAI starters | Skip for proposed TS/Next stack | Alternative only if contributors prefer |
| Gemini Chatbot, experimental RSC generative UI | Skip | Not necessary |
| Bot Protection, Rate Limiting | Borrow concepts | Abuse controls for hosted demo; verify current storage/library alternatives |

## Most relevant additional templates and tools
- **MCP Server on Next.js** [S27]: the public service template to evaluate if hosted MCP is permitted. It is a server-side adapter, unlike AI SDK's MCP client. Compare to a local stdio MCP using official SDK [S26].
- **ChatGPT Deep Research-compatible MCP** [S41]: uses search/fetch for knowledge retrieval; useful interface reference only if a licensed corpus exists. Don't build a vector store just for a single X URL.
- **ChatGPT app with Next.js / MCP Apps** [S42]: later UI if users prefer in-agent preview. Review current client support/authentication at time of design.
- **AI SDK Tools Registry** [S43]: Firecrawl is listed; browser tooling is also represented. Browse categories for approved content and browser providers. Existing tools are a potential way to avoid implementing an agent integration, not automatic authorization to call them. Other registry entries were not individually audited.
- **Vercel Connect** [S44]: investigate managed credentials/connectors only if hosted multi-tenant BYOK is needed. Provider-specific availability and key semantics must be verified. Prefer local keys initially.
- **Agent Skills standard** [S28]: portable instruction and optional script distribution. Publish only after stable CLI/tool contract.

## Runtime alternatives (hypotheses)
| Layer | First candidate | Alternative / decision |
|---|---|---|
| Core | TypeScript pure functions | Python if packaging/eval ecosystem wins; keep format contract language-neutral |
| UI/API | Minimal Next.js + Vercel | Hono/Cloudflare Worker for simple HTTP; benchmark Node dependencies/limits |
| Local MCP | Official TypeScript MCP SDK | No AI SDK necessary to serve deterministic tools |
| Remote MCP | Vercel Next.js MCP template | Deferred until terms, auth, cost resolved |
| Markdown rendering | AST/Defuddle where appropriate | Avoid model rewriting; use safe preview |
| Optional agent | AI SDK tool calling | Existing host agent + skill may suffice |
| Progress | HTTP streaming/SSE | Standard JSON first; durable queues/workflows only for long jobs |
| Testing | Vitest or Node test runner | Fixtures, integration and property tests; add eval harness independently |

No dependency selection or template fork is finalized. Verify Node/Vercel runtime constraints and versions at implementation. No package installation or code generation was done.
