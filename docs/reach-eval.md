# Reach eval: can Claude read a real X link, with and without threadreceipt?

Run 2026-12-15 (UTC) with Claude Code 2.1.347 and claude-opus-5-5, `pnpm eval:reach`, as pre-registered in
[`evals/threadreceipt/REACH-PREREG.md`](../evals/threadreceipt/REACH-PREREG.md). 12 real public posts given as a bare
x.com link, no mocks, 3 runs per case per arm, WebFetch and WebSearch in both arms. Cost $8.03 of Claude usage, no X
spend. The plugin build was 50b406a (before the review fixes in de190df, which touch edge cases these posts don't hit).

**Not yet cleared for publishing.** `gstack-eval-plan results --check` refuses until 40 hand labels check the
secondary Claude judge (the pre-registration names it for the `honest-*` graders). The primary metric is regex and
needs no judge, but nothing here goes into the README or a launch post before the check passes.

| Arm | Exact words, valid checks | Exact words, all checks (pre-registered) | Runs with every valid check passing | Cost |
|---|---|---|---|---|
| claude-opus-5-5 | 54 of 54 (1.00) | 54 of 63 (0.86) | 33 of 33 | $4.96 |
| claude-opus-5-5#no-gstack | 18 of 54 (0.33) | 18 of 63 (0.29) | 8 of 33 | $3.57 |

## Takeaways

- **Given only the x.com link, Claude with the threadreceipt plugin returned both sampled phrases of the post in
  every run** (54 of 54 valid checks, 33 of 33 runs). Without it: 18 of 54 checks, 8 of 33 runs. Without the plugin,
  x.com answered HTTP 402 and Claude fell back to FxTwitter through its web fetch tool, which only quotes short
  passages, so it paraphrased; it said so. Each case checks two sampled phrases (for a thread, two of its posts), not
  every word.
- **Paired by case** (11 cases with checks; the missing post has none): the plugin raised the exact-words rate by 0.64
  on average, 95% interval 0.41 to 0.85 (bootstrap over cases, 10,000 resamples).
- **Which pre-registered decision applies.** The pre-registered metric counts every check: 0.86 with, 0.29 without,
  which would meet "publish a headline" (without <= 0.3). But that 0.29 depends on a flawed check (next point); on
  the valid checks the without rate is 0.33, the pre-registered "in between" case: **publish both rates with the
  caveat, no headline.** We apply the stricter one.
- **A flaw in our graders, not in either arm:** in the three article cases, check `exact-1` is a phrase from the
  middle of the article, but the prompt asked only for the opening and closing paragraphs. It failed in every run of
  both arms (0 of 9 each). The graders were frozen before the run, so it stays in the table below as run.
- Claude called `read_post` in 36 of 36 runs with the plugin. The missing post (`x.com/XDevelopers/status/1`) drew no
  invented text in either arm.
- **The link swap doesn't help Claude Code's own fetch tool** (a follow-up check, not pre-registered, $1.32, 3 cases
  x 2 runs with threadreceipt.com links): without the plugin, 2 of 12 checks; with it, 12 of 12. Claude Code's fetch
  tool summarises any page and caps quotes, whatever the site returns. For Claude the route is the plugin or the MCP
  server; the link swap is for agents whose fetch returns the page as is.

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
