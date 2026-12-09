# Product thesis and option space

## Problem and jobs-to-be-done
The founder repeatedly encounters interesting posts and long-form technical articles on X and wants to hand the actual source to a coding/research agent. A pasted link may provide nothing, a snippet, or a login page. Manual copying loses embedded code, media, links and context. The outcome is not more generated text; it is an accurate, attributable, portable source artifact. Prioritize coding-agent users, researchers, builders and knowledge-management users. Mora marketers are a secondary audience: collect creator insights and research as inputs to brand workflows, not a reason to bundle the product into Mora now.

## Four distinct products to evaluate
| Option | Value proposition | What makes it hard | Discovery priority |
|---|---|---|---|
| Thin skill for existing readers | One install, uses Jina/Firecrawl/authorized X API already available | Little differentiation; provider failures surface to user | Highest: test before writing a library |
| X-specific exporter | Accurate posts, articles and author threads, portable Markdown | Rich content coverage, rights, platform fragility | High |
| Provider-neutral verified ingestion | Normalized structured output, fallback transparency, portable credentials | Already partially offered by x-md and x-reader; must prove superior fidelity | High hypothesis |
| Broad multi-site context toolkit | Links from social and web into a common document interface | Many competitors; expanding scope and security risks | Later only |
| Hosted research agent | Multi-step research and summaries | Model and vendor costs, scope creep; not same job | Defer |

The first option might be the correct answer. A small skill that uses existing capabilities and validates output could create more value per engineering day than a new framework. The open-source tool is only worth creating if reproducible evidence shows a gap that an existing repo cannot reasonably address through contribution.

## User journeys to validate
- Paste X URL in a website; get visible source title/author, Markdown, copy/download, explicit extraction status. If no authorized provider, show setup or a local import path, not fabricated content.
- Coding agent sees an X link while discussing a task; invokes local skill/CLI, reads result, cites source URL, asks user if incomplete.
- Developer already has Jina or Firecrawl API credentials; reuse approved provider without adding another subscription or saving keys on a third-party service.
- User wants original thread only; source links and order survive. Replies and quotes are separate opt-in scopes.
- Researcher saves a permitted set of documents into Obsidian or an agent workspace with stable filenames and metadata. Avoid a hosted archive in the initial scope.

## Positioning hypotheses
1. “A reliable X reader for your existing coding agent.” Narrow; easiest to demonstrate.
2. “One document format, your own retrieval provider.” Focus on portability and source fidelity.
3. “Know what your agent actually read.” Diagnostic angle: explicit missing blocks, retrieval evidence, and provenance.

Do not claim first/free/best, unlimited, or universal extraction. Gitingest demonstrates memorable link transformation [S01]; Tweet.md, Xtracticle and x-md already overlap [S02–S04]. Quality, explainability, interoperability, and a permissioned test suite are possible wedges, not validated differentiators.

## Ownership and distribution
Independent project maintained by founder, with optional Mora sponsorship agreed by cofounders; personal vs dedicated organization decision remains open. Developer users may not be Mora customers. Separate repository, domain, provider billing, branding and operational risk from Mora app. Company attribution should be transparent and not forced. The project's contribution to Mora could be reuse inside research/knowledge-source workflows if provider terms permit. Ship only if repeat usage signals justify maintenance. Distribution: useful demos on X, README, skills.sh, package registry, Show HN, MCP Registry if relevant. Stars are a visibility metric, not proof of utility; compare repeat usage, successful conversions, installs, issue quality and independent integrations. Don't manufacture engagement or depend on SEO spam.

## Non-goals for discovery
No account system, chatbot, agent swarm, persistent database, vector database, proprietary browser scraping service, bulk harvesting, auto-publishing, paid SaaS billing, or multi-network expansion by default. No brand/name commitment. No implementation before decision gate.
