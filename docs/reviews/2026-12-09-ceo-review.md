# CEO review: discovery decision

Reviewed: `docs/discovery-decision.md` at commit `ca4a830`, with evidence in `audit/`. Run with gstack
`/plan-ceo-review` on 2026-12-09, at strategy depth.

**Mode:** HOLD SCOPE. Provenance: the founder's standing instruction ("Bring me only these decisions: repo owner,
license, Arc Pro in the public app, project name, and any spend or live key. Decide everything else, write it
down, and keep going"). Under that instruction the lead resolves non-reserved findings and records them below. No
scope expansions were proposed. The only additions are repairs needed to meet the decision's own criteria.

**Design doc:** none. The `/office-hours` offer was skipped because the founder's prompt named either skill and this
one was chosen.

## Step 0

### 0A. Premise

- **Real problem.** An agent given an X link reads a login wall, a snippet or a partial thread and treats it as the
  source. The founder hits this weekly in Claude Code.
- **Does the plan solve it directly?** Yes, for the "treats it as whole" half. The "gets the content" half is
  already solved for free by FxTwitter-based sites (`audit/baseline-results.json`), which the founder won't build on.
- **Cost of doing nothing.** The founder keeps using x-md or Xtracticle and gets correct text on healthy days, with
  silent gaps on bad days (code evidence). No reputation project.
- **Premise risk (CRITICAL GAP, resolved below as D1).** The official API's `article` field is unverified. If it
  returns only `plain_text`, our article output is honest but structurally worse than free competitors.

### 0B. What already exists

| Sub-problem | Existing code or service | Reuse decision |
|---|---|---|
| Fetch from the official API | heyjello/x-to-markdown (MIT, ~830 lines); X's xmcp (no licence file; raw JSON only) | Re-implement a small fetch adapter; nothing to adopt |
| Article Draft.js to Markdown | mijomajic/x-to-md (MIT, best renderer, includes derived defuddle code) | Re-implement from the block and entity spec; credit ideas |
| Status model | runesleo/x-reader (MIT) | Re-implement the idea with structural coverage |
| Site, CLI and skill packaging | gitingest, repomix, openaeo | Patterns only |

### 0C. Dream state

```
CURRENT STATE                      THIS PLAN                                 12-MONTH IDEAL
Free sites return whole text   ->  Official-API core that states what it  ->  The tool agents and people trust
on good days and fragments         did and didn't get, a CLI and skill,      to say "this is the whole thing" or
on bad days, without saying        a capped free site, a published eval      "here is exactly what's missing";
which. Built on an unofficial                                                 the eval is cited by other tools
X interface.
```

### 0E. Mode

HOLD SCOPE: about 5 planned docs plus a later code slice, an added capability, and an explicit founder preference
for few questions. No new approach decision was needed.

## Review sections

### 1. Architecture

```
            ┌──────────── official X API (user key: CLI/skill; operator key: site) ───────────┐
URL/ID ─▶ identity ─▶ adapter ──raw API JSON──▶ normalize ─▶ coverage check ─▶ render (MD + JSON)
                         ▲                                                          │
 saved API JSON ─────────┘ (import)          pasted text ─▶ status: user-supplied   ▼
                                                                               CLI · skill · site
```

- **WARNING, resolved by D2.** "Local import" was undefined. Without a concrete input it can't be tested or
  trusted.
- Single point of failure: the official API. Accepted. It's the founder's chosen source, and the failure is visible
  as `unavailable` with a reason.
- Rollback: the CLI and skill are versioned packages; the site has a kill switch (see section 9).

### 2. Errors and rescue (capability level)

| Boundary | What can go wrong | User sees |
|---|---|---|
| URL identity | Not an X URL, `/i/article/` form, malformed ID | Specific error; `/i/article/` is resolved or explained, never 404'd silently |
| Official API | 401 bad key, 402/429 credits or rate limit, 404 deleted, protected, timeout | `unavailable` or `error` with a reason and next step; never empty Markdown |
| Thread lookup | Search window (7 days on some tiers), missing middle post, other authors' replies | `partial` with expected vs fetched counts |
| Article | Field absent, `plain_text` only, unknown block type | `partial` or "structure unavailable"; unknown blocks listed, never dropped |
| Import | Wrong JSON shape, pasted text | Shape error; pasted text is marked `user_supplied` and cannot be `complete` |

Implementation owner must prove: no path returns Markdown without a status, and no catch-all turns an upstream error
into an empty success.

### 3. Security

| Threat | Likelihood | Impact | Mitigated by |
|---|---|---|---|
| Key leak (CLI logs, site) | Med | High | Keys only from env; never in flags, logs or output; site never accepts keys |
| Prompt injection in post text | High | Med | Output frames content as quoted source; skill tells agents to treat it as data |
| XSS in site preview | Med | High | No raw HTML; sanitised Markdown preview; no remote images by default |
| Site cost abuse | High | Med | Daily budget, per-IP limits, kill switch (D3) |
| SSRF | Low | High | Only api.x.com is ever called; user input is parsed to an ID |
| Path traversal on CLI `-o` | Low | Med | Sanitised filenames, no symlink writes |

### 4. Data flow edge cases

Empty post text, media-only post, deleted mid-thread post, 25+ post threads (pagination), Unicode and surrogate pairs
in entity ranges, quoted post unavailable, article with only a cover image. All become fixtures before code.

### 5. Code quality

No code yet. Guard: one renderer, one status model, no provider abstraction beyond what two real inputs (official
API and import) need.

### 6. Tests

Covered by `04-evals-and-loops.md` plus D2. Every row in section 2 gets a fixture. The 2am test is a site request
when credits run out: it must show the quota message, not a 500 or an empty result.

### 7. Performance

Render is local and small. Latency is the API's. The site needs a short cache to protect the budget, capped by X's
freshness rule (D3).

### 8. Observability

The site counts conversions by status, credits spent per day, errors by class, and kill-switch state, with no URLs
or content in logs. The CLI writes nothing by default.

### 9. Deployment

Not in this gate. Site prerequisites before any deploy: founder approval, daily budget, kill switch, display
requirements met.

### 10. Long-term trajectory

Reversibility 4/5: an open core with one adapter. The path dependency is the status contract; version it from day
one (`schemaVersion`).

### 11. Design

UI scope exists (site). Deferred to the Arc design-system and full-page steps. The required states are already
listed in the plan: complete, partial, unavailable, quota used, error, long text, empty.

## Decisions (resolved by the lead under the standing instruction)

| ID | Finding | Decision |
|---|---|---|
| D1 | Official API may return articles as plain text only | Keep building. If the test shows plain text only, articles ship as text with status "structure unavailable from this source". The memo will say plainly that article structure is then worse than free FxTwitter tools. Honesty and compliance remain the wedge. |
| D2 | Import undefined | v1 import accepts (a) a saved official-API JSON response, which also makes the core fully testable offline, and (b) pasted text, always marked `user_supplied` and never `complete`. Saved page HTML is deferred. |
| D3 | Site obligations missing from the memo | Add X display requirements (unmodified text, author name, @handle and permalink), a cache TTL under 24 hours with no public gallery, a daily budget and kill switch, and per-IP limits. |
| D4 | xmcp audited only by docs | Done: `xdevplatform/xmcp@63d3436` generates tools from OpenAPI and returns raw JSON (code). Added to the audit. |

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | CLEAR | mode: HOLD_SCOPE, 1 critical gap (resolved as D1) |
| Outside Review | codex (disabled in config) | Independent 2nd opinion | 0 | disabled | no completed external review |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 0 | not run | — |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | not run | — |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | not run | — |

- **OUTSIDE COVERAGE:** codex outside voice disabled by config (`codex_reviews: disabled`); no completed external
  review. A fresh Opus reviewer is planned for the build per the founder's global rules.
- **VERDICT:** CEO CLEARED; eng review required.

**UNRESOLVED DECISIONS:**
- Founder-reserved: confirm the official API as the public site's source once the X API test result is in
  ("probably official API" so far).
