# 0006. Tests and evals

Status: accepted for the local fixture slice, 2026-12-09

## Context

The product claim is honesty about completeness, so the test suite has to prove it on the cases where tools fail,
not on the happy path. Live calls cost money and can't run in CI.

## Decision

- **Fixtures first.** `fixtures/` holds synthetic, authored official-API-shaped JSON (no real posts) plus a
  `manifest.json` with, per case: id, scope, the failure mode it covers, expected status and reasons, and the path
  to gold Markdown and JSON. About 20% of cases are a frozen held-out split, never used while fixing.
- **Failure modes covered:** deleted, protected, not found, quota exhausted, truncated long post without
  `note_tweet`, thread with a missing middle post, thread older than the search window, other authors' replies in the
  conversation, mid-thread URL, article with unknown block, article with plain text only, article with embeds and
  code, `/i/article/` URL, pasted text, Unicode and surrogate pairs in entity ranges, prompt-injection text.
- **Layers:** unit (URL identity, renderer), contract (normalise each fixture to gold JSON), parity (core = CLI =
  route), e2e (Playwright on the site with fixtures), security (injection, XSS in preview, path traversal on `-o`,
  no token in output).
- **`eval:offline`** scores every fixture: status accuracy, false-complete rate with both denominators, coverage,
  block fidelity against gold, attribution exactness, and render time. It writes
  `artifacts/evals/<run-id>/summary.{md,json}`, compares with the committed baseline, and exits non-zero on any
  regression.
- **Live checks** (`eval:live`) are opt-in, need a key and a budget flag, and never run in CI.
- Gold outputs change only with a written reason in the commit. Tests are never weakened to pass.

## What fixtures can't show (cold review finding 9)

Fixtures are authored by the same people who write the code, so zero false completes on them proves the rules are
implemented, not that real results are honest. They can't reveal search-index gaps, field-name drift or real article
shapes. A small live audit set, checked by a person against x.com, is planned once the founder approves keys and
budget; until then every eval report says "fixtures only".

## Consequences

A competitor comparison on these fixtures shows design differences (labelled as code evidence), not real-world
frequency.
