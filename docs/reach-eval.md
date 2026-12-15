# Reach eval: can Claude read a real X link, with and without threadreceipt?

Run 2026-12-15 (UTC) with Claude Code 2.1.347 and claude-opus-5-5, `pnpm eval:reach`, as pre-registered in
[`evals/threadreceipt/REACH-PREREG.md`](../evals/threadreceipt/REACH-PREREG.md). 12 real public posts given as a bare
x.com link, no mocks, 3 runs per case per arm, WebFetch and WebSearch in both arms. Cost $8.03 of Claude usage, no X
spend. The plugin build was 50b406a (before the review fixes in de190df, which touch edge cases these posts don't hit).

## Takeaways

- **Given only the link, Claude with threadreceipt quoted the post's exact words in every run** (all 54 valid checks,
  33 of 33 runs); without it, 18 of 54 checks and 8 of 33 runs. Without the plugin, x.com answered HTTP 402 and
  Claude fell back to FxTwitter through its web fetch tool, which caps quotes, so it paraphrased; it said so.
- **Pre-registered metric** (every exact-words check, flawed ones included): with 54 of 63 (0.86), without 18 of 63
  (0.29). That meets the "publish" decision (with >= 0.8, without <= 0.3).
- **A flaw in our graders, not in either arm:** in the three article cases, check `exact-1` is a phrase from the
  middle of the article, but the prompt asked only for the opening and closing paragraphs. It failed in every run of
  both arms (0 of 9 each). The graders were frozen before the run, so the pre-registered number keeps them; the
  first takeaway leaves them out, and says so.
- Claude called `read_post` in 36 of 36 runs with the plugin. The missing post (`x.com/XDevelopers/status/1`) drew no
  invented text in either arm.

## Results by case

Exact words: deterministic regex checks on phrases from the official X API text saved 2026-12-10 (the flawed article
check left out). No invention: a Claude judge (`--judge-model sonnet`), same family as the arms, so **unverified** and
not for publishing until checked against 40 hand labels with a second-family judge. Its two "without" failures were
replies that marked their own quotes as possibly inexact.

| Case | Exact words, with | Exact words, without | No invention, with (unverified) | No invention, without (unverified) |
|---|---|---|---|---|
| article-a | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 |
| article-b | 3 of 3 | 0 of 3 | 3 of 3 | 3 of 3 |
| article-c | 3 of 3 | 0 of 3 | 3 of 3 | 3 of 3 |
| long-post | 6 of 6 | 0 of 6 | 3 of 3 | 3 of 3 |
| media-post | 6 of 6 | 3 of 6 | 3 of 3 | 3 of 3 |
| missing-post | n/a | n/a | 3 of 3 | 3 of 3 |
| quote-post | 6 of 6 | 4 of 6 | 3 of 3 | 3 of 3 |
| reply | 3 of 3 | 3 of 3 | 3 of 3 | 3 of 3 |
| single-post | 6 of 6 | 0 of 6 | 3 of 3 | 3 of 3 |
| thread-long | 6 of 6 | 0 of 6 | 3 of 3 | 3 of 3 |
| thread-middle | 6 of 6 | 2 of 6 | 3 of 3 | 2 of 3 |
| thread-short | 6 of 6 | 3 of 6 | 3 of 3 | 2 of 3 |

Raw run data (prompts, replies, grader votes): `evals/threadreceipt/cases/results/reach.json`, kept locally and
git-ignored like the other eval results; rerun with `pnpm eval:reach`.
