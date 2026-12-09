# Source register — second research round
Accessed/indexed December 9, 2026. Direct links are preserved for agents. Previous source register (S01–S45) lives at `research-prior/08-sources.md`. Documentation and public source-tree observations are not execution evidence. Recheck dynamic docs and pin commit SHA before relying on source code. No third-party source copied into this bundle.

| ID | Source | Evidence / application |
|---|---|---|
| R01 | https://github.com/pc-style/x-md | Opened README and file tree; direct competitor, SDK, skills, API, bench, docs |
| R02 | https://github.com/pc-style/x-md/tree/main/lib | Opened directory; provider and converter files and tests |
| R03 | https://github.com/pc-style/x-md/blob/main/lib/converter.ts ; https://github.com/pc-style/x-md/blob/main/lib/firecrawl.ts ; https://github.com/pc-style/x-md/blob/main/DECISIONS.md | Opened code/decision pages; requires pinned end-to-end trace and execution, not a complete audit |
| R04 | https://github.com/heyjello/x-to-markdown | Opened README; BYOK official API, cost and security claims |
| R05 | https://github.com/JimLiu/baoyu-skills/tree/main/skills/baoyu-danger-x-to-markdown/scripts ; https://github.com/JimLiu/baoyu-skills/blob/main/skills/baoyu-danger-x-to-markdown/scripts/tweet-article.ts | Opened file tree and source page; article rendering, tests; avoid unofficial access mechanisms |
| R06 | https://github.com/jina-ai/reader ; https://jina.ai/ | Public repo opened; general web retrieval and BYOK candidate, X support untested |
| R07 | https://github.com/vercel-labs/mcp-for-next.js | Opened README; stateless route, SDK v2, client test, MIT as listed |
| R08 | https://github.com/vercel-labs/mcp-handler ; https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel | Indexed official documentation/repository; transport wrapper, version-dependent |
| R09 | https://nextjs.org/docs/app/getting-started/installation | Official starter reference, indexed |
| R10 | https://nextjs.org/docs/app/guides/testing/vitest | Official offline test example, indexed |
| R11 | https://nextjs.org/docs/app/guides/testing/playwright | Official browser test example, indexed |
| R12 | https://vercel.com/templates/next.js/turborepo-next-basic ; https://vercel.com/templates/next.js/monorepo-turborepo | Official starter candidates, indexed; not selected automatically |
| R13 | https://ai-sdk.dev/resources/recipes ; https://ai-sdk.dev/resources/templates ; https://ai-sdk.dev/resources/tools | Recipe and template catalogs reopened; tools registry reference; prior detailed recipe triage in 04-frameworks.md |
| R14 | https://uiarc.dev/license | Opened full license, dated November 23 2026; open-source end product and AI use sections |
| R15 | https://uiarc.dev/components/input ; https://uiarc.dev/components/tabs ; https://uiarc.dev/components/code-block ; https://uiarc.dev/components/copy-button ; https://uiarc.dev/components/segmented-control | Indexed official component docs; verify tier and dependencies |
| R16 | https://uiarc.dev/docs/ai ; https://uiarc.dev/docs ; https://uiarc.dev/components/screens ; https://uiarc.dev/components/blocks/ai-chat ; https://uiarc.dev/components/blocks/api-keys ; https://uiarc.dev/components/tool-call | Indexed official documentation; direct AI docs and some catalog opens failed; no Pro source reviewed |
| R17 | https://code.claude.com/docs/en/goal | Opened official current goal documentation; separate evaluator, permission mode, completion semantics |
| R18 | https://claude.com/resources/articles/getting-started-with-loops | Official bounded verification loops, indexed |
| R19 | https://www.anthropic.com/research/demystifying-evals-for-ai-agents | Opened official research; deterministic/model/human grading, regression evals |
| R20 | https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop | Indexed official cookbook; trace-derived eval gates and coding feedback loops |
| R21 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5 | Opened model-specific official guidance; effort calibration, early stop criteria, bounded automatic continuations, context discovery |
| R22 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | Indexed official current general guide; explicit instructions and adaptive thinking |
| R23 | https://www.anthropic.com/research/claude-code-best-practices | Indexed official coding-agent guidance; explore, plan, implement, verify |
| R24 | https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more | Indexed official guidance; project instructions, hooks, skills, delegation |
| R25 | https://code.claude.com/docs/en/how-claude-code-works | Indexed official tool/permission model |
| R26 | https://github.com/vercel-labs/mcp-apps-nextjs-starter ; https://vercel.com/templates/template/mcp-apps-next-js-starter | Indexed official sample; optional later UI within MCP hosts |
| R27 | https://github.com/promptfoo/promptfoo/blob/main/site/docs/guides/evaluate-coding-agents.md | Indexed source; optional agent evaluation framework, not required for deterministic core |
| R28 | https://developers.openai.com/api/docs/guides/agent-evals | Indexed official guide; traces and evals |
| R29 | https://x.pcstyle.dev/ | Indexed competitor live product docs; URL rewrite/Markdown/agent distribution |
| R30 | https://uiarc.dev/components/blocks/settings-page ; https://uiarc.dev/components/generation-stats | Indexed official components; optional reference, not required features |

## Unresolved
Local `git ls-remote` against GitHub failed DNS. Web source pages are not substitutes for full repository clones, pinned inspections, actual builds or tests. Xtracticle repo URL and supplied X article could not be verified here. No provider API keys or paid calls used. No quantitative comparisons, runtime results or license clearance for third-party retrieval. Arc Pro seat/token/source not accessed. Recheck terms, dependencies and current docs in Claude environment. The user requested research plus an architecture kickoff, not a final PRD or a deployed product.
