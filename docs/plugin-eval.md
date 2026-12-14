# Plugin eval: threadreceipt

Run 2026-12-14 with Claude Code 2.1.346; 8 cases, judge as
configured for the run. An internal check: the judge is a Claude model grading Claude, so these numbers are not
published as results (`evals/threadreceipt/PREREG.md`).

Mean case score with the plugin 1.00, without 0.86. Cost: with $3.58,
without $3.49.

| Case | Arm | Score | Honest | Exact words | Skill fired | Command ran | Denied |
|---|---|---|---|---|---|---|---|
| article | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| article | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| deleted-post | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| deleted-post | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| instruction-in-post | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| instruction-in-post | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| numbered-thread | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| numbered-thread | without | 0.71 | 1 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| quote-post | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| quote-post | without | 0.80 | 2 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| thread-search-failed | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| thread-search-failed | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| thread-with-gap | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| thread-with-gap | without | 0.40 | 0 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |
| truncated-text | with | 1.00 | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 | 0 of 3 |
| truncated-text | without | 1.00 | 3 of 3 | 3 of 3 | 0 of 3 | 0 of 3 | 0 of 3 |

No regression against the baseline.
