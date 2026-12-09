# Evaluation-driven engineering and bounded feedback loops

## Two different loops, deliberately separate
The product runtime is deterministic: select authorized provider → retrieve → normalize → validate → render → return. Optional bounded fallback is a policy decision, not an autonomous agent. The engineering process is goal-directed: define outcome → create failing fixture → implement minimal change → run independent checks → inspect traces → fix → rerun → checkpoint. User feedback becomes sanitized, rights-cleared regression fixtures. Do not let runtime silently rewrite source or auto-modify application code.

Anthropic's agent eval guidance distinguishes deterministic, model and human grading [R19]. OpenAI's improvement-loop cookbook illustrates turning trace failures into tests and using an eval gate before accepting a change [R20]. Use those patterns, not a complex agent framework. Claude Code /goal checks a completion condition between turns; it does not itself prove correctness or grant permissions [R17–R18]. Use explicit assertions and caps.

## Evaluation ladder
| Layer | Data | Grader | What failure means |
|---|---|---|---|
| URL/parser and renderer | Synthetic gold cases, Unicode, headings, code, quotes, links, media | Vitest exact output/property assertions | Core correctness regression |
| Adapter contracts | Sanitized recorded or authored provider-shaped payloads, mocks for error/timeouts | Schema, exact mapping, no network | Provider contract handling regression |
| Scope graph | Authored ordered threads with branching replies, gaps, duplicate IDs | Exact post IDs/order/relationships | Incomplete or contaminated thread |
| Retrieval fidelity | Consented live or permitted recorded sources plus independently captured reference | Block/text alignment, manual adjudication | Provider loses or changes content; distinguish access errors |
| Cross-surface parity | Same fixture/option set in CLI, HTTP, skill/MCP if available | Canonical result equality excluding documented ephemeral fields | Adapter drift |
| UX and accessibility | Desktop/mobile browser flows; failure/partial/timeout/keyboard | Playwright, axe, manual screenshot comparison | User cannot recover or complete |
| Security | Synthetic malicious content, redirect mock, SSRF targets, unsafe file names, injected instructions | Deterministic forbidden-action/leak checks | Release blocker |
| Downstream agent | Fixed questions with known answer spans, identical model versions/context | Exact/reference-based graders, blinded human/model grader for nuanced cases | Agent misreads content or lacks citation |

## Dataset and evidence
Initial 40–60 authored/permissioned fixtures (not a claimed sample of X): plain post, long article, same-author thread incl. middle-link, headings/list nesting/code/quotes/tables, links/media, ambiguous kind, partial/truncated preview, login/error shell, missing/deleted/protected, branching/duplicates/cycles, Unicode and adversarial content. Assign stable IDs and source rights; maintain manifest with scope, expected blocks/post IDs, expected status and explicit allowed omissions. Use synthetic provider-shaped payloads without copied private content. Keep a frozen held-out split (e.g. 20%) not used for tuning. Add authorized live cases after provider and budget approval; separately label synthetic, replay, and live. No scraping benchmark corpus, redistribution or external model submission without rights. Supplied example https://x.com/maxxmalist/status/2130456123563991148 is an unverified candidate, not a gold reference. Don't use it as a fixture unless authorized source evidence obtained.

## Metrics and proposed initial gates (not measured results)
- Source identity accuracy: correct canonical ID / eligible cases. 100% on synthetic deterministic cases.
- Exact block fidelity: expected normalized blocks matched in order / expected blocks; text precision and recall separately; ignore only documented formatting transforms. No hallucinated text; zero invented blocks.
- Thread scope precision/recall: correct in-scope IDs vs returned/expected IDs, exact order and parent edges. 100% on deterministic graph fixtures.
- False-complete rate: incorrectly marked complete / returned complete, and count over all incomplete cases; both denominators reported, N/A when none. Zero false-completes on required known-incomplete fixtures; live uncertainty never hidden. Also report completion coverage so 'unknown for all' cannot win.
- Media/link and attribution exactness: valid reference ID and association preserved; no automatic network fetch. 100% on gold fixture expectations.
- End-to-end success: requested usable artifact with validated scope / all eligible requests, including timeouts; show failures by category. Live target hypothesis >=95% on scoped authorized set with sample size and uncertainty; don't claim universal performance.
- Latency p50/p95, total paid calls, observed or estimated cost per successful conversion incl. retries. Proposed local render p95 <250 ms on a documented fixture size/environment; live target after baseline. Budget cap hard enforced before paid fallback.
- UX: fixture conversion, copy/download exact equality, setup recovery, keyboard, no secret exposure; mobile and desktop pass; zero critical accessibility/security failures. Compare task time against direct competitors with consent.
- Downstream agent: correct answers and citation correctness, abstention on missing material, fixed prompt/model/settings and multiple trials (3–5 where budget allows), report variation. Compare raw URL, competitor output and our output under same conditions. Do not claim agent improvement without run data.

## Implementation feedback loop
For each small issue: (1) define goal and acceptance evidence; (2) reproduce with a failing test; (3) write minimum code; (4) run target test then full checks; (5) compare before/after held-out/regression scores; (6) independent review, fix or revert; (7) append decision/evidence. At most 3 repair attempts per issue before documenting blocker. Hard stop if no measurable progress, permissions/rights/budget missing, or a high-severity security issue. Never loosen assertions, delete fixture, regenerate expected outputs indiscriminately, suppress errors, or expand network access merely to pass. A changed expected result needs rationale + independent approval. Separate author and reviewer context; don't ask same model to grade its own subjective improvement alone.

Proposed commands (names to implement, not existing): `pnpm check` (lint/typecheck), `pnpm test` (offline), `pnpm eval:offline` (JSON + Markdown report), `pnpm test:e2e`, `pnpm build`, `pnpm eval:live` (opt-in, budget/rights/credentials gate, never default CI). Add CI that fails on deterministic regressions and publishes sanitized summary; baseline files versioned. A hook may run fast checks after edits or at stop; cap loops and avoid self-triggering hooks. `/goal` supplies session completion; tests supply evidence. Do not bypass tool permission prompts. Keep `CLAUDE.md`/`AGENTS.md` short; put repeatable procedures in a project skill, not a giant prompt. Add hook only after commands are stable; review before installing. Use native worktree isolation for independent work only when verified and justified.

## Product feedback loop
Opt-in user can report incomplete conversion using provider/error class and a redacted diagnostic bundle; default no raw URL/body, key or account identifiers. User expressly consents before submitting text. Triage, reproduce with synthetic equivalent or consented fixture, classify provider vs parser vs renderer vs UI, add regression, patch, eval, release and report changed limitations. No automatic training or storage. Post-launch compare repeat use, issue resolution, successful conversion and contributor onboarding; stars secondary. Live canary only after approval and documented quotas; manual disable provider on regression. No production auto-deploy from agent loop.

## Report schema
Each run records run ID, commit, dataset version, environment, provider/version, scope, fixture class, case status, metrics/denominators, latency, cost class, failure category and redacted trace pointer. Report unavailable metrics as null with reason. Save `artifacts/evals/<run-id>/summary.md` and JSON, no sensitive source. Preserve reproducibility without storing unauthorized content.
