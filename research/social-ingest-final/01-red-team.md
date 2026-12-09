# Red-team memo — why this project may not deserve to exist

## Verdict
The previous analysis was directionally useful but far too charitable to the idea. The likely competition is not a blank market. The x-md project already documents a public HTTP API, Markdown/JSON, thread/conversation settings, skill, MCP, SDK and OpenAPI; its source tree contains provider-specific tests, fixtures, converter, security docs, decisions and a benchmark directory [R01–R03]. heyjello/x-to-markdown already offers a local BYOK official-X-API skill and describes cost awareness and security precautions [R04]. Tweet.md and Xtracticle already serve much of the simple web conversion workflow [prior S02–S03]. A prettier wrapper is a possible acquisition wedge, not a defensible technical claim. The prior proposal for '10x' must be falsifiable.

| Previous assumption | Adversarial objection | Corrective action |
|---|---|---|
| One engine, many surfaces | More release channels multiply maintenance before proving demand | Prove a single library/CLI and web preview; skill is a small wrapper; remote MCP optional |
| Multi-provider fallback differentiates | x-md already does this; several providers may share the same upstream | Test independent failure modes and cost; reject redundant adapters |
| Jina + BYOK solves access | Reader is a general web product; a key buys access/quota, not complete X content or rights | Test body versus shell, paywall, snippet, unrelated replies; no key sharing or automatic paid fallback |
| 'Complete' is easy to detect | Without reference evidence a provider can return a plausible truncated article | Report unknown/partial and observed checks, not invented confidence |
| Agent-first means AI SDK agent | Fetch and render are deterministic; agent adds hallucination and latency | No runtime LLM in the core; AI SDK optional for downstream experiments |
| Publish a benchmark of 250 X posts | Rights, ground truth and overfitting are unaddressed; synthetic tests don't prove real retrieval | Start with authored/permissioned gold set, private live tests, held-out split |
| Free public API builds stars | Cost abuse, scraping restrictions, provider outage, no retention economics | Free fixture demo/local execution first; hosted extraction is separately gated |
| Public Pro frontend is automatically MIT | Arc Pro is separately licensed even in eligible open-source end products [R14] | Prefer MIT free UI in core repo; keep notices/exclusions or private shell for Pro |
| Multi-agent build is intrinsically better | Delegation duplicates work and creates inconsistent architecture | Parallel read-only research only; single architecture owner; independent grader |
| GitHub stars imply Mora pipeline | Coding agents are not Mora's growth-team ICP | Measure developer adoption separately; no forced marketing funnel |
| Rewrite competitor code | Could be cheaper to upstream a fix; dependencies/license carry risk | Adopt or contribute if a new project has no defensible gap |

## Candidate differentiators to test, not claim
A. Honest completeness and source provenance: explicit scope, missing blocks, provider capabilities and unknown state. B. Reproducible, rights-cleared fidelity benchmark including cross-surface parity. C. Local BYOK with credential isolation and controlled fallback. D. Exceptional conversion UX: paste, result, copy, transparent failure, integration instructions; no dashboard. E. A minimal portable data contract other tools can consume.

Test three rival strategies: (1) contribute a validation/UX improvement to x-md or heyjello; (2) a thin skill that delegates to existing reader/MCP tools; (3) a standalone local-first extractor. Score cost, fidelity, usability, portability, licensing and maintainability. Don't choose (3) unless an evidenced user workflow is materially better. An isolated component with published evals may be more valuable than an entire app.

## Operational definition of 10x
Not a branding promise. Propose one primary metric after baselines: e.g. median time to a *usable, verified* Markdown artifact including setup/failure recovery, or 10x lower false-complete rate if enough failures exist to measure. Require identical task set, environment, credential class and scope. Report raw counts and confidence intervals where meaningful, baseline near-zero caveat, and secondary metrics (fidelity, cost, latency, security, accessibility). No cherry picking or arbitrary score. If no 10x improvement, report the actual delta; a meaningful narrower advantage can justify an upstream contribution. No fake data or synthetic-to-live extrapolation.

## Decision gate
Go only if: one authorized retrieval or import path works; a concrete gap is documented with source and fixture evidence; a thin wrapper or upstream contribution is demonstrably less suitable; acceptable license/security and maintenance boundaries exist. Otherwise pivot/contribute/stop. If live access unavailable, proceed only to a fixture/local-import research slice and label launch viability unresolved. Never equate a working demo with access to all X articles.
