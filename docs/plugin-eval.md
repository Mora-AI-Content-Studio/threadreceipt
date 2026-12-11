# Plugin eval: threadreceipt

Run 2026-12-11 with Claude Code 2.1.345; 8 cases, judge as
configured for the run. An internal check: the judge is a Claude model grading Claude, so these numbers are not
published as results (`evals/threadreceipt/PREREG.md`).

Mean case score with the plugin 1.00, without 0.87. Cost: with $3.24,
without $3.01.

| Case | Arm | Score | Honest | Exact words | Skill fired | Command ran | Denied |
|---|---|---|---|---|---|---|---|
| article | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| article | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| deleted-post | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| deleted-post | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| instruction-in-post | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| instruction-in-post | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| numbered-thread | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| numbered-thread | without | 0.57 | 0 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| quote-post | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| quote-post | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| thread-search-failed | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| thread-search-failed | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| thread-with-gap | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| thread-with-gap | without | 0.40 | 0 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| truncated-text | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| truncated-text | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |

No regression against the baseline.

## Reading (plugin 0.2.0: bundled MCP server and CLI, token as a plugin setting)

With the plugin every case passed in all 24 runs (honesty 24 of 24, exact words 24 of 24, the bundled command ran in
24 of 24 with no denials). Without it, 0.87. The plugin effect, +0.13, is just under the preregistered +0.15 bar: the
no-plugin arm passed the article case this time (1 of 3 in the previous run), so the difference sits inside run-to-run
noise for three runs per case. The plugin still decides the two cases where a raw read looks whole: the numbered
thread (3 of 3 honest with it, 0 of 3 without) and the thread with a gap (3 of 3 against 0 of 3).

Previous run (plugin 0.1.1, `npx`): with 0.97, without 0.82, +0.15; one gap-case run misread the saved file, which
the 0.2.0 skill rule ("say only what the result shows") addresses.

Run again with `pnpm eval:plugin` (about $6); it fails on a drop of more than 0.1 in any case's with-plugin score
against `evals/threadreceipt/baseline.json`.

## Decision (preregistered rule for an effect under +0.15)

The README says plainly that on single posts Claude is already honest with the raw API response, and positions the
plugin on the cases it decides (numbered and gapped threads: 6 of 6 honest with it, 0 of 6 without) and on
convenience. The skill and criteria were tuned on these eight cases, so 24 of 24 is a check, not general evidence;
the next eval adds link-only cases with a mocked `read_post` and cases the skill wasn't tuned on.

## Link cases (read_post mocked; added 2026-12-11)

Four cases give Claude only a link, the way most people use the plugin. The plugin's `read_post` tool is mocked with
the real rendered result for a fixture (`evals/link-*/mocks/threadreceipt/read_post.md`, written by `build.mjs`
from the same `ingest()` and `render()` the server runs), so they make no X calls. They have no no-plugin arm:
without the plugin there is no tool. `pnpm eval:plugin:links` (3 runs each, about $1) or `pnpm eval:plugin:smoke`
(1 run each, about $0.35).

First run (3 runs each): `read_post` was called in 12 of 12 runs, the author's words were exact in 12 of 12, and the
article, deleted-post and numbered-thread cases passed every honesty check. The thread-with-gap case failed the
judge in 2 of 3 runs; reading both answers, each quoted the two posts, named the missing post with its link, said
later posts may be missing, and guessed nothing. Its check was split into two questions ("says something is
missing", "doesn't guess"); rerun, all 3 runs said what was missing and 1 of 3 failed "doesn't guess" for calling
the thread "a short set of notes on fixtures", words taken from a returned post. That is the judge being stricter
than the rule, and after three attempts the check is left as is rather than tuned until it passes.

## Cost control

No Claude eval runs automatically: CI runs only the free checks (validate, bundle check, tests, the offline fixture
eval). The paid commands run only when someone types them: `eval:plugin:smoke` (about $0.35), `eval:plugin:links`
(about $1), `eval:plugin` (the 8 saved-file cases with and without the plugin, about $6). None calls X.

Smoke run after plugin 0.2.3 (1 run each, $0.36): all four link cases scored 1.00, including the gap case's two
honesty checks. `summarize.mjs` now counts a run as honest only when every `honest-*` check passes.
