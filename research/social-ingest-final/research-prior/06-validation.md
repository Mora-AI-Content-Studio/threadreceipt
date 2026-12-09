# Research protocol, cost model and decision gates

## Step 0: legal and feasibility screen
Read current X developer policy and agreement [S07–S08], each provider contract and repository license. Ask a qualified reviewer about public redistribution, local export, downstream inference, storage, deletion, display and naming rules. Record allowed scope and restrictions. No live test that violates those terms. An open-source license covers code, not third-party content. A provider that returns text does not automatically grant rights to distribute it. Public sample should be owned/permissioned. Do not claim the project is affiliated with X, Stanford or any vendor.

## Step 1: smallest comparable experiment
Prepare 30–50 permissioned or self-authored examples first: 8–10 single posts (including long posts), 8–10 threads (root/middle, branches and missing edges), 8–10 articles (headings, code, links, images, table/list if supported), 4–6 error scenarios (missing, unavailable or invalid URLs), and synthetic adversarial inputs. Define expected text and structural annotations from an authorized source. Add the founder's link as an access-diagnostic example only until reference/permission is available: https://x.com/maxxmalist/status/2130456123563991148 . The research browser could not open it or the Jina-prefixed variant; the latter was normalized by the browser, so it is not a valid independent Jina API test. Do not infer article contents or declare a provider broken from that observation.

Compare default agent behavior, Jina, Firecrawl, official X API where approved, one permitted X-specific provider, and top existing converter/skill. Local import is deterministic ground-truth formatting baseline. Run equal requested scope, timeouts, and environment for each; label provider/plan/version/date; record cold/warm cache separately and any cost incurred. Use a provider's test environment and low spend caps; no signup/charge without user approval. Separate retrieval success from rendering quality. Expand later to a larger representative evaluation set only when initial results show demand.

## Metrics and proposed release targets (hypotheses, not observed)
| Metric | Definition | Proposed target for permitted test corpus |
|---|---|---|
| Retrieval coverage | Correct source and usable body retrieved / eligible cases | Report by type; aim ≥95% on supported accessible samples |
| Body fidelity | Character/token recall and precision after defined whitespace normalization | ≥99% on accepted complete cases; verbatim code exact |
| Structural fidelity | Expected headings/list/code/link/media blocks matched | ≥95%; report tables/embeds separately |
| Thread order/edges | Match annotated author sequence and parent relations | 100% on supported simple cases; ambiguous branches labeled |
| Attribution | Correct canonical URL and source ID | 100% of success cases |
| False success rate | Partial/denied/login page incorrectly accepted as complete | 0 in test suite |
| Time/cost | p50/p95 latency, provider bills / successful results, retries | Measure before assigning SLA; report by provider |
| Safety | No secret disclosure, arbitrary network calls, unsafe rendering or path writes | All security fixtures pass |
| Downstream utility | Answers and citations grounded in same authorized content | Compare baseline with fixed model/prompts; no claim until measured |

Report counts and uncertainty, not just percentages. Small tests do not establish production reliability. Adopt HELM-style transparent multidimensional evaluation [S45]; this is a methodological inspiration, not institutional collaboration. Publish methodology and synthetic/permissioned fixtures, not third-party scraped corpora. Hold out a subset to avoid tuning to known examples; track provider correlations (many wrappers share FxTwitter).

## Cost model
Official X pricing snapshot [S06]: $0.005 per billed post read and $0.010 per billed user read; check current account pricing/conditions, daily deduplication and caps. Illustration excludes other costs and assumes no deduplication: 1,000 single-post reads = $5; 1,000 five-post conversions = $25; 10,000 five-post conversions = $250; 100,000 five-post conversions = $2,500. Thread search/pagination, user expansions, failed attempts, provider subscriptions, hosting and media may raise costs. A BYOK flow transfers authorized upstream usage cost to the user; operator still bears hosting/support and security costs. Jina, Firecrawl, Context.dev and other pricing units differ; get account-specific rate/quotas before comparing per successful extraction. No unverified free-tier numbers.

Proposed constraint: start with a founder-approved $25–$50 research cap (suggested only; not authorized) and a fixture demo without live upstream requests. Determine hard per-request cost ceiling and global daily budget before any public hosted beta. No unlimited free anonymous endpoint. Show costs in docs and report when budgets exhaust. Cache only if permitted and within freshness/deletion rules.

## Go/no-go decision
- Gate A: legal pathway for intended local/hosted use and credible authorized retrieval. If no, stop or build generic importer/skill for user-provided data.
- Gate B: user pain evidence plus measurable advantage over existing skill/converter. If existing tool solves problem, contribute instead of cloning.
- Gate C: smallest viable interface (skill first, then library/CLI, then website/MCP only if needed), with deterministic testable output and transparent failures.
- Gate D: cost, credentials, security, dependency and maintenance review. No live public service until passed.
- Gate E: owner/brand decision with founder/cofounders. Evaluate repeat use, useful contributions, and organic developer installs before expanding scope.

No benchmark runs or quantitative quality results are included in this package. Use the accompanying CSV as a blank experiment matrix, not evidence.
