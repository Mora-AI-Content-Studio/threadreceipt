# Competitor and reference teardown

Desk research only: these are advertised or repository-described capabilities, not measured results. Inspect actual code at a pinned revision before reusing anything; license and provenance review is mandatory.

| Project | Relevant overlap | Question to investigate |
|---|---|---|
| Tweet.md [S02] | URL swap; post/thread/profile/article, scope controls, agents, export formats and credit-based retrieval | Is a low-friction BYOK or local path sufficiently different? Compare article fidelity, cost and documentation |
| Xtracticle [S03] | Free website; exports, URL swap, MCP/raw Markdown; shared TypeScript converter and FxTwitter upstream described | Why build rather than contribute? Inspect converter, tests and license, actual thread scope, service limitations |
| pc-style/x-md [S04] | Markdown/JSON, context controls, provider fallbacks, skill-friendly routes and provider/cache reporting | Highest-priority architecture comparator; directly overlaps proposed routing/provenance wedge; test provider claims, inspect partial-result signaling |
| heyjello/x-to-markdown [S20] | Official X API v2 local BYOK skill, post/thread/article support | Could solve core workflow already; inspect article fidelity, pagination and security |
| Baoyu Skills [S23] | X-to-Markdown skill with content and media handling | Distribution and fixture patterns; review approach for authorization and reuse; no assumption it is permissible in our service |
| x-to-md [S24] | Browser extension/CLI and FxTwitter upstream | Compare local download UX and dependency risk |
| thieung/defuddle [S22] | Cloudflare worker, general URL parsing + X-specific adapter | A compact alternative deployment/reference architecture |
| decocereus/xtract [S25] | X URLs to agent-ready Markdown/JSON/plain text | Compare interface and documented failure handling |
| runesleo/x-reader [S29] | Multi-platform reader with X provider chain including Jina | Compare breadth vs quality; no use of techniques that circumvent platform controls |
| daymade/twitter-reader [S12] | Agent skill, Jina response checking | Reuse ideas for conservative validation, inspect source/license |
| Gitingest [S01] | One URL transformation, open-source code context | Distribution and instantly recognizable UX; not a direct extraction competitor |
| Jina Reader [S11] | One URL prefix, open-source reader | General extraction and simple HTTP interface |
| Obsidian Defuddle [S21] | HTML content parsing and CLI | Reuse rendering / clean extraction components |

## Compare against five alternatives, not just build vs no build
1. Existing agent already reads X without additional tools.
2. Existing reader plus a portable skill/instructions layer.
3. Contribute to or fork an existing X converter (respect license; credit upstream).
4. Build a minimal local-first adapter/normalizer with a narrow scope.
5. Build a full multi-provider website/API/MCP suite only after evidence supports it.

## Teardown checklist for Claude/Codex
For each of top five repos, record commit SHA, license, dependencies, provider order and gating, supported input types, article rendering coverage, CLI/MCP/skill contracts, whether provider calls use user's own credentials, error states, tests and public issues. Record date and observed evidence. Review code for credential leakage, rights issues and dangerous network behavior. Compare test results using same authorized fixtures and scope. Avoid cloning competitor branding or copying without compliance. No repo cloning or source-level audit was performed during this research pass.

## Product pull hypotheses
A new repo has to beat existing options on a problem that users actually care about. Test three differentiators: correct author-thread reconstruction, explicit completeness/diagnostics and provider portability. A single generalized adapter is not a unique selling point because x-md and x-reader already describe provider fallback. Interview 5–10 AI builders about recent real incidents, which tool they tried, what failed, and whether installing a skill alone would be enough. Ask for a concrete permitted URL, not hypothetical feature ratings. Release a tiny benchmark report or a contribution first if the standalone product is not justified.
