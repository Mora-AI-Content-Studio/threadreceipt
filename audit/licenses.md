# Licences

Not legal advice. Checked 2026-12-09 from the licence file at each pinned SHA. No third-party code has been copied
into this repo. Our code re-implements behaviour from interfaces and requirements; where an idea comes from a
repo below, `THIRD_PARTY_NOTICES` will credit it even though no code is copied.

## Audited repositories

| Repo | Licence file | Licence | Reuse rule for us |
|---|---|---|---|
| pc-style/x-md | LICENSE | MIT; `src/gradients-pro/*` is someone's paid licence | Ideas only. Never touch the Pro files. |
| heyjello/x-to-markdown | LICENSE | MIT | Ideas only |
| tweet-md/skill | LICENSE | MIT (skill text only) | Ideas only |
| mijomajic/x-to-md | LICENSE | MIT, includes code derived from kepano/defuddle (notice kept) | Ideas only; do not derive code |
| runesleo/x-reader | LICENSE | MIT | Ideas only |
| JimLiu/baoyu-skills | LICENSE | MIT | Ideas only; never its access code |
| decocereus/xtract | LICENSE | MIT | Nothing |
| yshmarov/x2md | LICENSE | MIT | Ideas only |
| kepano/defuddle | LICENSE | MIT | Candidate dependency for a later "import a saved page" path; would be an npm dependency with notice |
| thieung/defuddle | none | Unlicensed (README claims MIT) | Do not use |
| daymade/claude-code-skills | LICENSE | MIT | Ideas only |
| FxEmbed/FxEmbed | LICENSE.md | MIT | Not used (founder decision: no unofficial provider) |
| jina-ai/reader | LICENSE | Apache-2.0 | Not used |
| firecrawl/firecrawl | LICENSE | AGPL-3.0 (SDKs MIT) | Do not copy |
| firecrawl/firecrawl-mcp-server | LICENSE | MIT | Not used |
| vercel-labs/mcp-handler | none in tree | Apache-2.0 per package.json | If used, as an npm dependency only |
| vercel-labs/mcp-for-next.js | LICENSE | MIT | Pattern reference |
| coderamp-labs/gitingest | LICENSE | MIT | Pattern reference |
| yamadashy/repomix | LICENSE | MIT | Pattern reference |
| wespreadjam/openaeo | LICENSE | MIT | Packaging pattern |
| xdevplatform/xmcp | none in tree | Unlicensed | Not used |
| zendegani/XClipper | LICENSE.md | PolyForm Noncommercial 1.0.0 | Do not use |

## UI (Arc)

Arc's licence (uiarc.dev/license, dated 2026-11-23 per the bundle; to re-read before any Pro file enters the repo)
lets Pro components ship inside an open-source end product only with Pro notices kept and the files excluded from
the project's own licence, never as a library or template. Recommendation pending the founder's decision: free Arc
components only in the public repo, MIT throughout. Per-component tiers are recorded in the design-system inventory.

## Content

The project's licence covers code only. X content stays under X's terms (`audit/primary-sources.md` section 2).
Fixtures are synthetic and authored here; no captured X pages or real posts are committed.

## Dependencies

None yet. Each dependency added in Gate 2 gets a row here with its licence and why it was chosen.
