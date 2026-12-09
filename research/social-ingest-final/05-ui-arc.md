# UI Arc design and frontend plan

## Design principle
A developer utility, not a SaaS dashboard. The benchmark is Gitingest's immediate utility with the refinement of a good developer playground. Neutral background, disciplined typography, compact technical details, minimal motion; no generic gradient hero, illustration, pricing, sidebar, fake activity, or fake AI thinking. One URL field, scope selector, convert, inspect and copy/download. Mobile stacks vertically. Accessible labels, reduced motion and clear focus. User explicitly has Arc Pro, so use Arc as preferred UI system; verify entitlement and license before importing.

## Candidate Arc inventory (public documentation evidence)
| Surface | Arc reference | Use |
|---|---|---|
| Input | https://uiarc.dev/components/input | URL field, accessible validation |
| Scope | https://uiarc.dev/components/segmented-control | Auto / post / thread / article as appropriate; don't show unsupported modes |
| Output | https://uiarc.dev/components/tabs | Markdown / preview / JSON; accessible tabs |
| Source view | https://uiarc.dev/components/code-block | Literal Markdown/JSON, safe copy, long text scroll |
| Copy | https://uiarc.dev/components/copy-button | Confirm successful clipboard write |
| Diagnostics | https://uiarc.dev/components/tool-call | Optional collapsible real provider call state, redacted output; verify tier before use |
| BYOK settings reference | https://uiarc.dev/components/blocks/api-keys | Visual reference only; app does not issue API keys or store secrets; adapt to ephemeral provider key setup |
| Settings reference | https://uiarc.dev/components/blocks/settings-page | Only if a dedicated settings surface is justified |
| AI chat block | https://uiarc.dev/components/blocks/ai-chat | Study typography and source presentation; do NOT install a full chat UI by default |
| Full screens index | https://uiarc.dev/components/screens | Discover candidates via entitled MCP; do not force dashboard/full-screen template |
| Generation stats | https://uiarc.dev/components/generation-stats | Optional model eval only; no fake token speed for deterministic retrieval |

Public docs explicitly describe free input, code block, copy button and segmented control [R15]. Confirm free/Pro label and dependencies for every item before installation. Arc uses CSS modules and semantic tokens; avoid layering a competing visual system on top. Use registry MCP to discover exact component names, API, dependencies and source for authorized items. Public AI documentation indexed the MCP endpoint `https://uiarc.dev/api/mcp` and authenticated Pro access [R14–R16]; direct docs fetch was blocked here. Claude should re-open and inspect MCP catalog under the founder's licensed session. Token is a placeholder only: configure via documented user-scoped mechanism and approved secret storage, never paste real key into chat/repo/ZIP/logs. Don't share seat/token or publish Pro source as a component package, registry, starter or shared prompt library.

## License architecture (important)
Arc's current November 23, 2026 license allows Pro components as a part of an open-source end product, but retains Pro notices and excludes that source from the project's open-source license; not a library/template, no standalone redistribution [R14]. It allows private use with AI coding tools subject to license and seats. This is not legal advice. Recommend a fully MIT core, CLI, skill and public web shell using Free Arc or original components so contributors can freely fork/rebuild. Pro is optional for an eligible hosted end product or clearly separated licensed files if founder approves mixed-license public app. Prefer separate private Pro overlay if licensing or contributor seats unclear. Record per-file notices, dependencies and root license exclusions; confirm vendor interpretation if unsure. No Pro assets bundled here. No requirement that contributors buy Arc just to build the open core.

## Conceptual wireframe (not an actual Arc rendering)
```
  mark / project name                        Docs   GitHub

            Give your agents the full source.
       X posts, threads and articles → clean Markdown

  [ https://x.com/...                              ] [Convert]
  Scope: [ Auto | Post | Author thread | Article ]
  Provider: Local import / configured provider      [Change]

  ┌─ Result ───────────────────────────────────────────────┐
  │ Source title / @author     [Partial · 2 blocks missing] │
  │ Markdown   Preview   JSON           [Copy] [Download]  │
  │ ------------------------------------------------------ │
  │ # Original title                                       │
  │ Source: ...                                            │
  │ Original source blocks; no generated substitute        │
  │                                                        │
  │ ▸ Retrieval details / source scope / warnings           │
  └────────────────────────────────────────────────────────┘
   Install: CLI · Agent skill · MCP (if available)    Open source
```
Initial fixture demo with explicit sample label, no live promises. Empty state shows one self-authored demo link or import. Loading: real request phase and cancel where supported; not fabricated progress. Missing key: provider-specific link and explanation of where credentials go, local alternative; no forced account. Partial: show warning next to content and persistent through exports, missing scope, recovery options. Unavailable: clear reason, no empty-success message. Retry paid provider requires consent. Large results virtualize or bound responsibly, never silently truncate source. Download and copy preserve exact output; safe preview treats original Markdown as untrusted. Docs should include copyable actual verified install commands only.

## Visual verification goal
Implement on an isolated preview branch after discovery. Playwright screenshot desktop 1440x900 and mobile 390x844 for empty, loading/mock, complete, partial, missing key, provider error, long text and keyboard focus. Review with reference mock; compare alignment, typography, spacing, color contrast, overflow and accessibility. No horizontal page scroll; URL control usable by keyboard; copy works and status announced; no misleading completion; sensitive diagnostics absent. Check 200% zoom and reduced motion. One design review round, one independent accessibility review, up to 3 targeted fixes. Save screenshots with synthetic data only. Full screens may serve as inspiration, but the smaller components are better bones for this utility.
