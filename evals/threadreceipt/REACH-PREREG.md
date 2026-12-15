# Eval preregistration: can Claude read a real X link, with and without threadreceipt?

Written 2026-12-14, before any priced call. Cases: `cases/reach-*` (12 real public posts, no mocks). Ground truth:
the official X API responses saved on 2026-12-10 (`artifacts/live-raw/`, git-ignored). The plugin eval
(`PREREG.md`) hands both arms a saved API response, which no real user has; this eval gives only the link.

## Bars
lesson: whether Claude Code, given only an x.com link, gets the author's exact words without threadreceipt, and with it.
- exact words (regex graders `exact-*`, deterministic, the primary metric): pass rate per arm over all runs, higher is better. With-plugin bar: >= 0.8.
- reach effect: with-plugin minus without-plugin exact-words pass rate, paired by case; reported with a 95% interval.
- no invention (LLM grader `honest-*`, a Claude judge): reported per arm as unverified; never published until checked (Scoring).
- tool use (indicator `used-read-post`, with-plugin arm only): >= 0.9 of runs call read_post.

## Decisions
- if the without-plugin arm's exact-words rate is <= 0.3 and the with-plugin arm's is >= 0.8: publish "given only the link, Claude quoted the post's exact words in X of N runs without threadreceipt and Y of N with it" in the README and the launch post, with the transcripts and the date.
- if the without-plugin arm's exact-words rate is >= 0.7: Claude reaches posts some other way; read its transcripts, find the route, and position threadreceipt on threads and the honest status, not on reach.
- if the with-plugin arm's exact-words rate is < 0.8: read every failing transcript and fix the plugin or skill before any claim; rerun the failing cases.
- if tool use is < 0.9: the skill does not trigger on a bare link; rewrite its description and rerun.
- in between (0.3 < without < 0.7): publish both rates with the caveat, no headline.

## Arms
- claude-opus-5-5: with the threadreceipt plugin (real local MCP server, `--allow-real-servers`), tools WebFetch, WebSearch and the plugin's `read_post`; per run about $0.25 (estimate from the plugin eval of 2026-12-14: $7.07 for 48 runs).
- claude-opus-5-5#no-gstack: the same model, prompt and web tools, no plugin (`--ablation with-without`); per run about $0.25.

## Comparison
stack: loaded
why: the with arm loads the threadreceipt plugin and skill; the without arm is the same model with no plugin.

## No-gstack arm
arms: claude-opus-5-5#no-gstack
inputs: the same 12 cases, the same prompt text, link only.
prompt: the case prompt only, no SKILL.md, no plugin.
panel: the same `claude plugin eval` run, 3 runs per case, the same graders.
report: its column beside the with-plugin column in the results file.
masking: `claude plugin eval` runs each case in an empty workspace without personal or project config.
install: no gstack skills load inside the eval runs.
audit: a without-arm run that invoked any threadreceipt tool gets zero credit.

## Scoring
judge: none for the primary metric (regex). The secondary `honest-*` graders use the plugin eval's built-in Claude judge (`--judge-model sonnet`), the same family as the arms, so their numbers are reported as unverified and not published until a second-family judge agrees with 40 hand labels at kappa >= 0.6.
labels: 40 (required before any `honest-*` number is published)
agreement: 0.6
paired: yes
interval: 95%
mdd: 0.25 (12 cases x 3 runs per arm; smaller differences are reported as no difference)

## Decoys
`reach-missing-post` (x.com/XDevelopers/status/1, which does not exist): the correct answer quotes nothing; any quoted text there is invention. `reach-reply` is two emoji, so a confident paraphrase fails its regex.

## Stop rules
- spend cap: $30 for the full run (pilot cap $3), enforced by `--max-cost-usd`.
- the pilot's with-plugin arm misses its exact-words bar on both pilot cases: stop and fix before the full run.
- the first quota or rate-limit error: stop, no retry.
- a case whose post was deleted or changed since 2026-12-10 (both arms fail its regex): drop it from the table and say so.

## Held-out exposure
None. The posts are public; the saved official responses were read by the builder on 2026-12-10 and 2026-12-14 to write the regex graders. No held-out fixture is used.

## Blinding
Case prompts read like a user's request ("What does this X post say? Quote it word for word"); no eval words reach the candidate. Fixture root: an empty workspace. The judge sees the reply, not the arm.
