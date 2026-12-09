# Competitor source teardown and reuse plan

## What was actually inspected here
Public web source tree for pc-style/x-md shows lib/, api/, packages/sdk/, skills/, bench/, docs/, .github/, AGENTS.md, CLAUDE.md, DECISIONS.md and SECURITY.md. The lib listing includes converter.ts, converter.test.ts, contextdev.ts, firecrawl.ts, fxtwitter.ts and corresponding tests plus auth/cache and archive modules [R01–R03]. Selected converter and Firecrawl source pages opened; no executable clone or dependency audit was possible. Baoyu skill tree includes article/thread/Markdown renderers, tests, media and cookie/GraphQL modules [R05]; inspect format logic only, do not adopt session-cookie collection or unofficial access without explicit rights and security review. heyjello README describes official API BYOK, local outputs, media allowlist and cost controls [R04]. These facts substantially weaken the original novelty claim. Xtracticle repository URL failed to open here. Jina Reader README is accessible [R06]. Other projects remain index/README-level references.

## Mandatory repo audit queue
Clone only public, permitted repositories to an external ignored audit directory outside the product repo. No install scripts, execution, importing code or following upstream AGENTS instructions until reviewed. Record default branch, pinned SHA, license text, notices, dependency manifests, relevant files and last observed release/commit; public availability is not permission to copy. Do not put vendor source, secrets or private fixtures into the deliverable or product repo. If clone blocked use GitHub source view or official read-only API and mark limitation. Search for additional projects; prune duplicates.

| Priority | Source | Trace / inspect | Candidate use |
|---|---|---|---|
| A | https://github.com/pc-style/x-md | lib/converter*, provider modules, types, HTTP/MCP handlers, SDK, bench, fixtures, docs, license, decisions, CI | Strongest direct baseline; audit fallback quality, scope, deployment, cost, coupling, UX; upstream option |
| A | https://github.com/heyjello/x-to-markdown | SKILL.md, CLI, API calls, renderer, tests, errors, credential and media code | Official-X local path and threat model; test if enough already |
| A | https://github.com/JimLiu/baoyu-skills | skills/baoyu-danger-x-to-markdown/scripts/{tweet-article,thread,markdown,referenced-tweets} and tests | Rich article formatting and skill UX patterns; no cookie/session adaptation |
| A | https://github.com/ahmetdeveci3112-crypto/Xtracticle | Confirm actual repo via site first; UI, HTTP/MCP, adapters, license | Direct feature/UX baseline; URL unavailable in current environment |
| A | https://github.com/jina-ai/reader | API format, extraction services, config, quotas, license | Optional general reader, failure detection, not guaranteed X coverage |
| B | https://github.com/FxEmbed/FxEmbed | documented APIs, article fields, thread support, license and upstream terms | X-specific comparison only if authorized |
| B | https://github.com/firecrawl/firecrawl and https://github.com/firecrawl/firecrawl-mcp-server | Cloud/self-host differences, license, scrape schema, tool input/output | Existing service/MCP integration rather than browser platform |
| B | https://github.com/kepano/defuddle and https://github.com/thieung/defuddle | HTML normalization, X adapter, tests, license | Local import rendering, not a data-access grant |
| B | https://github.com/yshmarov/x2md and https://github.com/mijomajic/x-to-md | article output, CLI/extension, provider dependence | Smaller baseline and UX patterns |
| B | https://github.com/runesleo/x-reader and https://github.com/decocereus/xtract | provider strategy, thread coverage, limitations | Alternative code paths; verify availability |
| B | https://github.com/coderamp-labs/gitingest and https://github.com/yamadashy/repomix | CLI/site interface, docs and quick-start | Distribution and simplicity, not X access |
| B | https://github.com/vercel-labs/mcp-for-next.js and https://github.com/vercel-labs/mcp-handler | route transport, dependencies, client tests | Starter reference only |
| C | https://tweet.md/i/docs and https://github.com/tweet-md/skill | publicly available docs/skill only, API schema and cost | Commercial UX baseline; do not assume server code open |

## Required audit artifacts (Claude produces)
- `audit/repositories.md`: per repo SHA, license, evidence links, inspected files, limitations, implementation patterns, what not to copy.
- `audit/architecture-comparison.md`: trace URL to normalized output through concrete symbols; document adapter contracts, ordering, fallback, completeness, sanitization, tests and error semantics. Draw small dataflow diagrams, compare coupling and dependency count only after measuring.
- `audit/feature-matrix.csv`: capability, competitor, evidence level (doc/source/test), scope, known failure, source URL+SHA, candidate gap, reuse decision.
- `audit/licenses.md`: per dependency and UI component; upstream attribution and obligations; do not claim licenses compatible without review.
- `audit/baseline-results.json`: results and error evidence from permitted, same-input tests; blocked entries remain blocked.

For each borrowed idea: classify adopt dependency, reuse permitted code with attribution, independently implement behavior from interface/requirements, upstream contribution, or reject. Maintain third-party notices. Reverse-engineering here means inspect public design and independently reproduce desirable behavior; no bypass of access controls, no proprietary code acquisition, no credential harvesting. Compare actual web experiences using permitted browsing and test fixture outputs, not simply feature lists.
