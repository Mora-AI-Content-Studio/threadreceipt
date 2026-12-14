# First-visit UX review

A repeatable critique of the web page, run after any visible change. It tests what a first-time visitor understands,
not whether the code is tidy. Started 2026-12-13 after the founder found that the status legend reads like results
they had already run, and that the page shows no X or Claude mark.

## Loop

1. Capture: `BASE_URL=<server> node apps/web/scripts/ux-capture.mjs artifacts/ux-review/<run-id>` (through
   `~/.claude/bin/machine-lock`). It writes the first screen and full page, light and dark, desktop and phone, and the
   result after picking a sample.
2. Review blind: a fresh-context subagent (Opus; never the session that made the change, never Fable) gets only the
   image paths and the questions below. It doesn't see the code, this file's history or earlier runs.
3. Record the answers and scores in `artifacts/ux-review/<run-id>/review.md`, and the summary line in the table at the
   bottom of this file.
4. Fix the lowest-scoring item, then run again. At most three rounds per change, then stop and list what's left.

The loop is only trusted if the baseline run independently finds the problems the founder reported (the legend
reads like results; no X or Claude mark). If it misses a known problem, fix the questions before the page.

## Questions (answer from the images only)

The questions don't name sections or hint at the answer: the baseline run, given "are they results?", answered the
legend correctly and missed the confusion the founder had.

Glance (fold images only, before opening the full pages)
1. In one sentence, what does this site do, and for whom?
2. What would you do first, and where on the page?

Comprehension (full pages)
3. List every place the page shows a status (a coloured mark plus a word such as a status name). For each: did you
   cause it, is it an example, or is it a key? How could you tell, and how long did it take?
4. Which products or services does this work with? For each, say whether you saw its logo or only its name.
5. Why would you use this over copying the post's text yourself?
6. Is anything on the page addressed to you that you didn't understand, such as names, jargon or numbers?

Trust and polish
7. Anything that looks unfinished, misaligned, or inconsistent with the rest of the page?
8. Does the page look like a credible, premium tool? What one change would raise it most?

## Scoring

The reviewer scores each of questions 1 to 6 from 0 to 2: 0 wrong or missing, 1 partly right or had to work for it, 2 clear at a glance. Comprehension
(questions 1 to 6) out of 12 is the headline number; questions 7 and 8 are listed as findings.

| Run | Date | Change | Comprehension /12 | Top finding |
|---|---|---|---|---|
| baseline | 2026-12-13 | f5b9548 (old questions) | 9 | Preloaded result not labelled as an example; "live off" only in fine print |
| r1 | 2026-12-13 | X mark, way marks, legend key; stricter questions | 8 | Preloaded result still reads as something the visitor ran |
| control | 2026-12-13 | baseline images, r1 questions | 8 | Same score as r1; legend not confusing to the reviewer on either page |

Each row is one reviewer, so a one-point difference is noise. Compare runs only with the same questions.
| r2 current | 2026-12-13 | fa84b1e | 8 | Preloaded result still reads as caused; why-use-it below the fold |
| r2 proposal | 2026-12-13 | /proposal prototype (uncommitted) | 8 | "What Claude sees" mismatches the card (1 vs 2 gaps); no footer or name; phone overflow |
| r3 proposal | 2026-12-13 | /proposal after r2 fixes (uncommitted) | 8 | Example content reads as real clickbait and contradicts its tick; two examples feel contradictory |
| r4 proposal | 2026-12-13 | /proposal after r3 fixes (uncommitted); round cap reached | 8 | Agent card shows a partial status before anything has run; result lands below the fold |

The 0 to 2 scale has saturated at 8 over five runs, while the findings kept changing. Read the findings, not the
total, until the scale is finer (for example, seconds to answer question 3).
| r5 real | 2026-12-13 | 381cd1c rebuilt page (not pushed) | 8 | Green tick beside "Partial"; result pill missing its status mark |
