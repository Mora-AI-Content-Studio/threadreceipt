# Goal: threadreceipt listed in the Claude plugin directory, first time right

Written 2026-12-11. The launch-ready goal below is done except founder steps; its limits on a private repo no longer
apply (the repository is public).

## The condition (paste after `/goal`)

```
threadreceipt is submitted once to the Claude plugin directory and passes, with nothing to rename later: the portal's own Validate shows no blocking findings for plugins/threadreceipt at the submitted commit; name, display name, author, description, keywords and icon match the final brand and the READMEs; a fresh agent with the plugin installed from this repo's marketplace and the founder's token saved in the plugin setting reads a real thread through read_post and acts on its status; CI is green and docs/STATUS.md, GOAL and both READMEs say what was submitted and when.

Preconditions only the founder or Anthropic can meet (listed as WAITING with the one step until met): Mora's Verified request approved (CASE-FEBF5CC6); the brand final (palette and mark); the X token saved in /plugin → threadreceipt → Configure; rotated X keys.

Or done when what is left only waits on a precondition, written in docs/STATUS.md with its step. Before submitting: run the portal's Validate, read docs/claude-plugin-requirements.md, and show the founder the final listing (name, icon, text) for a yes. Limits: no production deploy without the founder's yes; X spend at or under $10 by the ledger; keys never printed or committed; Claude eval spend is fine (Max plan), X spend is not.
```

# Earlier goal (2026-12-10): launch-ready threadreceipt

Written 2026-12-10 after the founder's "yes to all" on Q1–Q6 (see `.scratch/launch-ready/spec.md`). The previous goal
(private preview) closed with every clause shown except an exact per-app spend figure, which the X console may not
offer; this goal reads spend from its own ledger instead and lists founder-only steps as preconditions.

## The condition (paste after `/goal`)

```
threadreceipt is ready to launch: a developer runs `npx threadreceipt <link>` or installs the Claude plugin, and gets the author's exact words, the thread in order, and a status that is never complete when anything is missing or unchecked, with a published eval that shows it is more honest than the alternatives on recorded failures. Dieter Rams' bar: useful, understandable, honest, thorough to the last detail.

Preconditions only the founder can meet (each listed as WAITING with its one step until met; none blocks the others): rotated X keys in .env.local (ticket 01); npm publish run or approved (ticket 05).

Done when all of this is shown in this conversation:
1. Thread rewrite (ticket 02): a fresh Opus review approves the design before code; thread assembly is one pass over the reply graph; the three findings in docs/STATUS.md are fixtures that pass; every existing fixture keeps its status; eval:offline prints 0 false completes; a fresh Opus review of the diff leaves no critical or high open.
2. Spend ledger (ticket 03): every script that calls X appends to one ledger, and `pnpm spend` prints the running total, at or under $10 for this goal's X calls.
3. Honesty eval (ticket 04): recorded failure cases replayed through threadreceipt and every alternative that can run offline at a pinned SHA; a table of false-complete rates with both denominators is printed and written to docs/eval-report.md; a fresh reviewer checks the method.
4. Package (ticket 05): version 0.1.0 packed, the tarball installed in a temp folder converts a real link, the skill and README use `npx threadreceipt`; after the founder publishes, `npx threadreceipt@0.1.0 <link>` works from a clean folder.
5. Plugin (ticket 06): a fresh agent in a clean folder installs the plugin from the Mora-AI-Content-Studio marketplace with no clone or build, reads a real thread and acts on its status.
6. Keys: after rotation, the old token returns 401 and the preview converts with the new one.
7. Floor: typecheck, lint, test, eval:offline, build and e2e exit 0; latest CI green; docs/STATUS.md and README current.

Or done when what is left only waits on a founder precondition and is listed as WAITING with its step, or when the third fix round on any one item has run and what remains is written up in docs/STATUS.md with evidence.

Limits: repo stays private, preview stays private (no shared budget store yet), no production deploy (only --target preview), npm publish only by or with the founder's approval, X spend at or under $10 for this goal by the ledger, keys never printed or committed, no unofficial X endpoints, no Mora code, keys or data. Heavy commands through machine-lock; reviewers never share the builder's context.
```

## Checklist

| Item | State | Evidence |
|---|---|---|
| 01 Rotate keys | WAITING on founder | |
| 02 Thread rewrite | done; fresh Opus diff review: no critical or high | T22–T31, property test (500 graphs), live replay unchanged, eval 0 false complete |
| 03 Spend ledger | done (f62a0c8) | `pnpm spend` |
| 04 Honesty eval | done; fresh method review: sound with changes, all ten taken | `docs/eval-report.md`: posts and articles 0/10 vs 4/10 presented whole; threads by rule |
| 05 npm publish | done: 0.1.0 (2026-12-10), 0.2.0 (2026-12-11, trusted publishing with provenance), 0.3.0 (2026-12-13, quoted author and article) | `npx threadreceipt@0.2.0 --help` and `threadreceipt-mcp` from an empty folder |
| 06 Plugin from marketplace | 0.2.5 (2026-12-13: quoted post author and quoted article text; strict validation clean). 0.2.4 installs from this repo's marketplace (8 files, strict validation clean); the bundled CLI runs in auto mode; read_post with the token setting shown by a fresh agent on a live post (2026-12-11). Claude directory: validated, not submitted; waits on Mora's Verified request | ADR 0007, `docs/claude-plugin-requirements.md` |
| 08 Plugin evals | 48 runs: with plugin 24/24 honest; effect +0.13 (bar +0.15, preregistered decision applied). Link cases with read_post mocked: smoke 4/4 after 0.2.3 | `docs/plugin-eval.md` |
| 07 Floor | green at 20e1adb (CI); preview redeployed with the new thread code | |
