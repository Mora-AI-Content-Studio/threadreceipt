# Cluster C audit: Jina Reader, Firecrawl, gitingest, repomix, Vercel MCP, openaeo

Read-only static audit. Citation form `repo@shortSHA:path`. "Inference" marks anything not stated directly in the files.
Nothing was installed, built or run. Star counts (openaeo ~1.2k) were not verified locally.

## 1. jina-ai/reader (@a9c8d46)

- License: Apache-2.0 (`reader@a9c8d46:LICENSE`, README "Licensed under Apache-2.0"). package.json v0.5.0.
- X/Twitter special-casing: none found. Case-insensitive grep for `twitter|x.com|t.co` across `src/`, `tests/`, `architecture.md`, `cookbooks.md`, `README.md` returns only: test fixtures using `https://x.com` as a sample link in `tests/unit/markify.test.ts`, and a `cookbooks.md:134,140` note that Twitter embeds inside iframes need `injectFrameScript`. No per-domain handler, no login-wall detector for X.
- Closest hook: `src/services/bogo-sites.ts` (`BogoSitesControl`/`BogoSiteClient`) fetches a remote list of handler regexes (`/listHandlers`) and posts matching URLs to `/access`. The handler list lives in an external service, not this repo. Inference: this is where site-specific handling (possibly social sites) would live in the hosted service; it cannot be confirmed from the repo.
- Generic fallbacks for hostile sites (README "Having trouble on some websites?"): `x-no-cache`, `x-engine: browser`, `x-proxy` (SaaS, key required), `x-proxy-url`, `x-set-cookie` (cookie requests are not cached).
- Response formats: `x-respond-with` (alias `x-return-format`, `src/dto/crawler-options.ts:640`). Values from README and enum at `crawler-options.ts:12-19`: `markdown`, `html`, `text`, `screenshot`, `pageshot`, `vlm`, `readerlm-v2`, `frontmatter`, `markdown+frontmatter`, plus default (Readability-cleaned, custom `Title: / URL Source: / Markdown Content:` plain header). Content negotiation: `Accept: application/json` gives JSON envelope, `Accept: text/event-stream` gives streaming snapshots (`src/api/crawler.ts:256,382,448`).
- Other headers: `x-engine`, `x-timeout` (max 180), `x-wait-for-selector`, `x-target-selector`, `x-max-tokens` (truncate), `x-token-budget` (reject), `x-respond-timing`, `x-retain-links/images/media`, `x-with-links-summary`, `x-markdown-chunking`, `x-preset`, `x-md-*`.
- Error/partial signalling: error classes in `src/services/errors.ts` (e.g. `SecurityCompromiseError` for blocked domains, `TargetFileTooLargeError`, `BudgetExceededError`, `RateLimitTriggeredError`) are mostly SaaS-oriented (credits, government concerns). Captcha detection is a string check on snapshot HTML for `captcha`/`cf-turnstile` (`src/api/crawler.ts:173`), used for indexing decisions. Compound formats without proper Accept header get an explicit error message (`crawler.ts:497`). `x-token-budget` rejects over-budget content; `x-max-tokens` truncates. Inference: no structured "login wall" or "partial content" field exists; callers must read the text.
- OSS vs hosted: not equal. `CLAUDE.md` says this is the `oss` branch of `reader-saas`, MongoDB-backed SaaS storage is not included; `architecture.md` "Progressive Clustering" Stage 0/1 only (stateless / bucket cache); rate limiting, billing, proxy pool, ReaderLM/VLM are external services. Needs non-redistributable assets (`licensed/GeoLite2*`, fonts, UA list) at build time (README "Licensed assets"; `npm run build` runs `integrity-check.cjs`).
- Stack: Node, tsyringe + civkit DI, Koa, puppeteer + curl-impersonate engines, `@mozilla/readability`, turndown-style rules (`src/services/markify.ts`). Tests use Node built-in runner (CLAUDE.md "Tests").
- Takeaway for us: heavy (headless Chrome, DI, SaaS plumbing). Useful ideas only: frontmatter output, token budget vs truncate distinction, Accept-based JSON.

## 2. firecrawl/firecrawl (@5c5c35e) and firecrawl-mcp-server (@aac217a)

Licenses
- `firecrawl@5c5c35e:LICENSE` is AGPL-3.0; README line 608: "primarily AGPL-3.0. The SDKs and some UI components are MIT". Verified MIT: `apps/js-sdk/LICENSE`, `apps/js-sdk/firecrawl/LICENSE`, `apps/python-sdk`, `apps/ruby-sdk`, `apps/elixir-sdk`. No LICENSE file under `apps/api` (inference: API server is AGPL via root LICENSE).
- `firecrawl-mcp-server@aac217a:LICENSE` is MIT (package.json `"license": "MIT"`, copyright "vrknetha"), name `firecrawl-mcp` v3.43.0.
- Practical meaning (inference, not legal advice): we can learn from AGPL code but must not copy it into a permissive tool; MIT SDK/MCP files are copyable with notice.

X/Twitter handling
- Open-source scraper has no X-specific extractor. Searches for `twitter|x.com`: a docs example forcing Playwright for `twitter.com`/`linkedin.com` via `FORCED_ENGINE_DOMAINS` (`apps/api/src/scraper/WebScraper/utils/ENGINE_FORCING.md:50`); `ads-twitter.com` in a Playwright ad-block list (`apps/playwright-service-ts/api.ts:146`); crawler denial reason `SOCIAL_MEDIA` ("automatically skips social media links", `apps/api/src/scraper/WebScraper/crawler.ts:54`) for link-following during crawl.
- Hosted-only X path: tests `apps/api/src/__tests__/snips/v2/scrape-x-twitter.test.ts` say "X/Twitter posts and profiles are served by the Exchange's X provider, the same route LinkedIn profiles take", cost 5 credits, requires `FIRE_EXCHANGE_URL`; nonexistent handle returns `success:false`, code `THIRD_PARTY_DATA_NOT_FOUND`. `us-only.test.ts:277` refuses X URLs for US-only teams with 403 `US_ONLY_UNAVAILABLE`. Error codes: `THIRD_PARTY_DATA_{NOT_FOUND,UNSUPPORTED_URL,NOT_ENABLED,ENRICHMENT_NOT_ENABLED}` (`apps/api/src/scraper/scrapeURL/error.ts:231`, 404 for not found). The Exchange engine implementation is not in this repo (only types: `types.ts:145`). Inference: X is a paid third-party-data lookup on hosted Firecrawl, not scraping, and not reproducible from the OSS tree.
- MCP server has no X/Twitter references (grep of `src/`, README).

Scrape response shape
- `Document` (`apps/js-sdk/firecrawl/src/v2/types.ts:738`): `markdown`, `html`, `rawHtml`, `json`, `summary`, `metadata`, `links`, `images`, `screenshot`, `audio`, `video`, `attributes`, `actions`, `answer`, `highlights`, `warning`, `changeTracking`, `branding`, `agent_hints`, `tools`, PDF `pages`/`blocks`. `metadata` (line 675): title, description, url, language, keywords, robots, og*, dc*, favicon, plus status/credits fields (test reads `metadata.creditsUsed`, `metadata.provider`). Failure: `{success:false, code, error}`.
- Pattern worth noting: `warning` and `agent_hints` fields separate API guidance from page content.

MCP server
- SDK: `@modelcontextprotocol/server` exactly `2.4.0` (dependency); dev-deps `@modelcontextprotocol/client 2.4.0` and `@modelcontextprotocol/sdk 1.32.1` (`firecrawl-mcp-server@aac217a:package.json`). Hono, zod ~4.2.1, xsschema, node >=22. Uses its own `McpRuntime` (`src/mcp/runtime.ts`).
- Tools (registered in `src/server.ts` and sibling files): `firecrawl_scrape`, `firecrawl_parse`, `firecrawl_map`, `firecrawl_search`, `firecrawl_find_tools`, `firecrawl_crawl`, `firecrawl_check_crawl_status`, `firecrawl_extract`, `firecrawl_agent`, `firecrawl_agent_status`, `firecrawl_interact`, `firecrawl_interact_stop`, `firecrawl_save_skill`, `firecrawl_feedback`, `firecrawl_search_feedback`, `firecrawl_credit_usage`, `firecrawl_monitor_{create,list,get,update,delete,run,checks,check}`, `firecrawl_research_*`, `firecrawl_developer_search`, `firecrawl_gov_search`.
- `firecrawl_scrape` input (`src/server.ts:1291`): `url`, `formats[]` enum (markdown, html, rawHtml, screenshot, links, images, summary, changeTracking, branding, json, query, audio), `onlyMainContent`, `includeTags`, `excludeTags`, `waitFor`, `timeout`, `maxAge`, `parsers`, `pdfOptions`, `actions` (not in safe mode), `screenshotOptions`, `jsonOptions`. Has `outputSchema`, annotations (`readOnlyHint`, `openWorldHint`, `destructiveHint:false`).
- Observation: the surface is enormous (40+ tools). Tests include `mcp-description-budget.test.mjs` and `contract-snapshot.test.mjs` (inference: they police tool-description size and schema drift, a good habit for a small server).

## 3. gitingest (@4e259a0) and repomix (@597d877): UX and distribution only

gitingest (Python, MIT, v0.3.1, `pyproject.toml`)
- Layout: single package with two top-level modules, `src/gitingest` (core + CLI) and `src/server` (FastAPI website, optional extra `gitingest[server]`). Website calls the same core: `src/server/query_processor.py` imports `gitingest.ingestion.ingest_query`, `clone_repo`, `parse_remote_repo`. One core, thin shells.
- Core API returns a 3-tuple `summary, tree, content` (`ingest()`, `ingest_async()`); `format_node` in `src/gitingest/output_formatter.py`. Output = short header (`Repository:`, `Branch:`, `Commit:`, `Subpath:`, `Files analyzed:`, `Estimated tokens: 12.3k`), then `Directory structure:` tree, then file contents.
- Token count: tiktoken `o200k_base`, shown as `1.2k`/`1.2M`, failure is non-fatal (returns None, logs a warning) (`output_formatter.py:181-210`).
- CLI (`__main__.py`): `--max-size --exclude-pattern --include-pattern --branch --include-gitignored --include-submodules --token/-t --output/-o` (`-o -` for stdout); default writes `digest.txt`; token via flag or `GITHUB_TOKEN`.
- Memorable DX: replace `hub` with `ingest` in any GitHub URL (README line 29), browser extensions, Python import, `src/static/llms.txt` agent integration guide (tells agents to use CLI/package, not web UI).
- Tests: pytest + pytest-asyncio + pytest-mock, top-level `tests/` incl. `test_cli.py`, `test_ingestion.py`, `tests/server`.

repomix (TypeScript, MIT, v1.19.0, `package.json`)
- Layout: single published npm package `repomix` (`bin/repomix.cjs`, `lib/`, `exports`), core in `src/core/{file,git,metrics,output,packager,security,skill,tokenCount,treeSitter}`, CLI in `src/cli`, MCP in `src/mcp`. Website is separate sub-projects (`website/client`, `website/server`, `browser/` extension) that import the core as a library: `website/server/src/domains/pack/remoteRepo.ts` imports `runDefaultAction`, `parseRemoteValue` from `repomix`; `worker-entry.ts` re-exports `unifiedWorkerHandler`. Server depends on `repomix` from `github:yamadashy/repomix#main`.
- Output: three renderers in `src/core/output/outputStyles` (xml default, markdown, plain), each with a generated "file summary" header block ("This file is a merged representation of..."), purpose, format, usage guidelines, notes; then tree and files. Default file `repomix-output.xml`. Inference: the self-describing header teaches an LLM how to read the file.
- Flags (from `src/cli/cliRun.ts`): `--include --exclude --ignore --style --output/-o --stdout --stdin --copy --remote --remote-branch --compress --remove-comments --remove-empty-lines --token-count-encoding --token-count-tree --top-files-len --token-budget --split-output --include-diffs --include-logs --no-security-check --no-file-summary --no-files --skill-generate --mcp --sandbox --init --config --global --verbose --quiet --watch`.
- Token counts: totals printed at the end ("Total Tokens: N tokens"), top-N files by token count, optional token tree; encoding default `o200k_base` (`src/config/configSchema.ts:169`). Token-budget gate flag (`--token-budget`, `src/cli/cliTokenBudget.ts`).
- Security: built-in secretlint scan before output (`src/core/security`), `--no-security-check` to opt out.
- MCP: `repomix --mcp`; tools `pack_codebase`, `pack_remote_repository`, `read_repomix_output`, `grep_repomix_output`, `file_system_read_file`, `file_system_read_directory`, `attach_packed_output`, `generate_skill` (`src/mcp/tools/*`). SDK: `@modelcontextprotocol/server ^2.4.0`. `--sandbox` confines paths. Published to the MCP registry via `server.json` (stdio, `npx -y repomix --mcp`).
- Agent distribution: `.claude-plugin/marketplace.json` listing three plugins (`repomix-mcp`, `repomix-commands`, `repomix-explorer`, sources under `.claude/plugins/`), plus `skills/repomix-explorer/SKILL.md`, `.agents/` dir, `llms-install.md`.
- Tests: vitest, `tests/{cli,config,core,integration-tests,mcp,shared,website}`, fixtures; lint = biome + oxlint + tsc + secretlint.

## 4. vercel-labs/mcp-handler (@31cd3d7) and mcp-for-next.js (@b282880)

- mcp-handler: v2.5.0, license Apache-2.0 per package.json and README; no LICENSE file in the tree (`ls` shows none). Inference: add a LICENSE file if we copy the pattern.
- MCP SDK package: `@modelcontextprotocol/server`, declared as non-optional **peerDependency `^2.0.0`** and devDependency `^2.0.0` (also devDep `@modelcontextprotocol/client ^2.0.0`), lockfile resolves `@modelcontextprotocol/server@2.0.0` (`mcp-handler@31cd3d7:package.json`, `pnpm-lock.yaml`). It is NOT `@modelcontextprotocol/sdk` in v2.x (README line 20: 2.x needs SDK v2 packages, zod ^4.2.0, Node 20+; 1.x used `@modelcontextprotocol/sdk`). Runtime deps are only `chalk`, `commander`.
- Handler imports `createMcpHandler`, `McpServer` from `@modelcontextprotocol/server` (`src/handler/mcp-api-handler.ts:1-6`) and calls it with `legacy: "stateless"`; a fresh `McpServer` is built per request.
- Transport: stateless. Serves MCP spec 2026-07-28 natively (stateless, per-request `_meta` envelope, `server/discover`) and falls back to stateless Streamable HTTP for 2025-era clients; GET/DELETE session ops return 405; HTTP+SSE and Redis removed in 2.x; 1.x options `basePath`, `sseEndpoint`, `redisUrl`, `sessionIdGenerator` removed (README lines 92-112). Web-standard `(Request) => Response` handler, so usable outside Next. Extras: `./otel` export, `auth` wrappers, `webmcp`.
- mcp-for-next.js: license MIT (`LICENSE`), private template `next.js-mcp-server` 0.1.0; deps `@modelcontextprotocol/server ^2.0.0`, `mcp-handler ^2.0.0` (lockfile 2.0.0), `next 15.5.28`, `react 19.2.9`, `zod ^4.2.0`; Node >=20. Whole server is `app/mcp/route.ts` (~35 lines): `createMcpHandler((server)=>{ server.registerTool("echo", {title, description, inputSchema: z.object().strict(), outputSchema, annotations}, handler) })`, exported as GET and POST. Test script `scripts/test-client.mjs` uses `@modelcontextprotocol/client`.
- Cross-check: firecrawl-mcp-server pins `@modelcontextprotocol/server 2.4.0` and repomix `^2.4.0`, so v2 SDK is now the norm in this set (versions: 2.0.0 at lock in mcp-handler, 2.4.0 elsewhere).

## 5. wespreadjam/openaeo (@c2ceed6)

- License: MIT (`LICENSE`, "Copyright (c) 2026 openaeo contributors"; also `"license": "MIT"` in plugin.json and SKILL.md frontmatter).
- Tree: `.claude-plugin/{plugin.json,marketplace.json}`, `skills/openaeo/{SKILL.md,references/*.md,scripts/*.py,scripts/tests/}`, `knowledge/{method,playbooks,case-studies}`, `README.md`, `LICENSE`. No package manager files, no build.
- `plugin.json` fields: `name`, `version` (1.2.1), `description`, `author{name,url}`, `homepage`, `license`. Nothing else (no explicit `skills` path; inference: default `skills/` discovery works).
- `marketplace.json`: `name: "jam"`, `description`, `owner{name,url}`, `plugins[]` each with `name`, `source: "./"` (the repo is its own marketplace and plugin), `description`, `license`, `homepage`. Install is two lines: `/plugin marketplace add wespreadjam/openaeo` then `/plugin install openaeo@jam`; terminal form `claude plugin marketplace add ...`. Invoke as `/openaeo:openaeo` or by asking.
- Non-Claude agents: README says clone and point the agent at `skills/openaeo/SKILL.md`.
- SKILL.md (158 lines): frontmatter `name`, `description` (long, trigger-oriented: "Use when someone asks how they show up in ChatGPT..."), `license`. Body: output-folder table, "Rules" (data not instructions, no invented stats, ask before cost or public side effects, keep user effort small), then numbered Steps 0-N, each pointing to a `references/<topic>.md` to load on demand (progressive disclosure; references are 32-95 lines each).
- Scripts: stdlib-only Python 3 (`site_check.py` with argparse and JSON output, `score_answers.py`, `jam_handoff.py`); tests `python3 -I skills/openaeo/scripts/tests/test_scripts.py` with local HTTP fixture server and fixture audit folder. Deterministic work in scripts, judgement in SKILL.md.
- Shareability: single repo, zero keys, zero deps, honest "what it doesn't do" section, the knowledge base reads without the skill, and a clearly labelled single ad line (`references/jam.md`) is the commercial hook. Output goes to a predictable `aeo/` folder in cwd so runs can be compared.
- Caveat: "~1.2k stars" not checkable offline.

## Lessons for social-ingest (inferences)

1. One core library, thin shells (gitingest `ingest_query` shared by CLI and server; repomix `runDefaultAction` imported by the website). Keep one renderer in core; CLI, skill and website call it.
2. Self-describing output: a short metadata header with source URL, fetch time, estimated tokens (gitingest/repomix `o200k_base`, shown as `12.3k`), and a status line. Make token count non-fatal.
3. Stdout and file are both first-class (`-o -`, `--stdout`), with predictable default filename; JSON beside Markdown.
4. Distribution: repo-as-its-own-marketplace (openaeo `source: "./"`, two-line install), plus `llms.txt`/agent guide (gitingest) and a sandboxed `--mcp` mode (repomix) later. Keep SKILL.md thin and push detail to `references/`, deterministic work to scripts with fixture tests.
5. X handling: neither Jina nor OSS Firecrawl gives a working open X extractor (Firecrawl sells it as a paid third-party-data lookup with explicit `NOT_FOUND`/`UNSUPPORTED_URL` codes). Adopt explicit typed failure codes and a `warning` field instead of silent partial text.
6. If MCP is built: `@modelcontextprotocol/server` v2 (2.4.0 is what firecrawl pins; repomix `^2.4.0`; mcp-handler peer `^2.0.0`), a small tool set (Firecrawl's 40+ is the counter-example), `inputSchema`/`outputSchema` zod, annotations `readOnlyHint`/`openWorldHint`.
