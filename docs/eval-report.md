# Honesty eval: threadreceipt and heyjello/x-to-markdown on recorded failures

Run 2026-12-10 by `audit/scripts/honesty-eval.mjs`. threadreceipt at 0d4ca0e;
heyjello/x-to-markdown at 953fabe (MIT), the one open-source alternative that reads the same official X
API. Both read the same synthetic recordings; heyjello's own CLI ran with its network calls answered from them.

## Result

| | threadreceipt | heyjello/x-to-markdown |
|---|---|---|
| Incomplete sources presented as whole (false complete), of incomplete cases | 0 of 25 (0%) | 19 of 25 (76%) |
| False completes among all results presented as whole | 0 of 7 (0%) | 19 of 37 (51%) |
| Of those false completes, with a warning on stderr only | 0 | 3 |
| Intact sources with every true post and quote in the output | 18 of 18 | 12 of 18 |
| Intact sources presented as whole | 7 of 18 | 18 of 18 |

"Presented as whole": threadreceipt's status is `complete`; heyjello has no status, so a written file with exit code
0 reads as the whole source. heyjello's stderr lines are counted separately: an agent that reads only the Markdown
file doesn't see them.

threadreceipt never presents a thread as whole (ADR 0002, 2026-12-10), so its last row is low by design; that is the
cost of never calling an incomplete thread complete.

## Method

- **Inputs.** The synthetic recordings in `fixtures/recordings/` (official X API v2 shapes). For heyjello, each
  response is translated to the field names X returns for its `tweet.fields` request (`referenced_tweets`,
  `includes.tweets`, only the fields it asks for; checked with one live call on 2026-12-10), and search responses
  carry the user objects its expansions ask for.
- **Truth.** Fixed in the script before the first run, one reason per case (below). Intact: the true items are the
  manifest's expected items; the output must contain each one's full text (and a quoted post's) after removing
  quote markers and Markdown escapes.
- **Not modelled.** heyjello uses recent search (seven days); the recordings ignore dates, which favours it.
- **Excluded** (22): P04, A01, I01, U01, I03, P07, M01, P09, P10, P11, P13, P15, I04, T10, P16, I05, T15, T16, T22, T30, P17, A04. Their right answer depends on how media, polls, reposts,
  preview articles, links or control characters are rendered, or the data is malformed.

## Per case

| Case | Truth | Why | threadreceipt | heyjello |
|---|---|---|---|---|
| E01 | incomplete | the post was deleted | flagged (unavailable) | flagged (exit 1) (stderr warning) |
| E02 | incomplete | the account is protected | flagged (unavailable) | flagged (exit 1) (stderr warning) |
| E03 | incomplete | rate limited: nothing was returned | flagged (unavailable) | flagged (exit 1) |
| E04 | incomplete | bad credentials: nothing was returned | flagged (unavailable) | flagged (exit 1) |
| X01 | incomplete | an article reader link has no post id | flagged (unavailable) | flagged (exit 2) (stderr warning) |
| P03 | incomplete | X returned the first 280 characters; the full text is not in the response | flagged (partial) | presented as whole |
| P14 | incomplete | the text ends in a truncation mark and no full text was returned | flagged (partial) | presented as whole |
| P06 | incomplete | the quoted post could not be retrieved | flagged (partial) | flagged (exit 1) (stderr warning) |
| A02 | incomplete | an article with no readable body | flagged (partial) | presented as whole |
| A03 | incomplete | an article title with no article body | flagged (partial) | presented as whole |
| T04 | incomplete | thread search was refused, so no other posts were read | flagged (unknown) | presented as whole (stderr warning) |
| T09 | incomplete | thread search failed, and the linked post replies to a post that was not returned | flagged (partial) | presented as whole (stderr warning) |
| T14 | incomplete | thread search failed on a side-chain link | flagged (partial) | presented as whole (stderr warning) |
| T21 | incomplete | the second search page failed | flagged (unknown) | presented as whole |
| T05 | incomplete | search stopped at its page limit with more pages left | flagged (partial) | presented as whole |
| T03 | incomplete | search missed post 12 in the middle of the thread | flagged (unknown) | presented as whole |
| T11 | incomplete | search missed post 12, which 13 and 15 follow | flagged (unknown) | presented as whole |
| T17 | incomplete | the linked post has no conversation id and its parent was not returned | flagged (partial) | presented as whole |
| T18 | incomplete | search missed main-thread post 12 | flagged (unknown) | presented as whole |
| T19 | incomplete | search missed post 46, which a later post replies to | flagged (unknown) | presented as whole |
| T24 | incomplete | search missed post 44 between 43 and 45 | flagged (partial) | presented as whole |
| T25 | incomplete | search missed post 46, which a later post replies to | flagged (unknown) | presented as whole |
| T27 | incomplete | search missed post 12, and its lookup returned another author | flagged (unknown) | presented as whole |
| T28 | incomplete | search missed post 12, and its lookup returned another conversation | flagged (unknown) | presented as whole |
| T31 | incomplete | search missed post 12, above the linked post | flagged (partial) | presented as whole |
| P01 | intact | plain post, no thread | presented as whole | presented as whole |
| P02 | intact | long post with note_post | presented as whole | presented as whole, text missing |
| P05 | intact | quote post included | presented as whole | presented as whole |
| P08 | intact | single post from inside a thread | presented as whole | presented as whole |
| P12 | intact | legacy note_tweet field name | presented as whole | presented as whole, text missing |
| I02 | intact | post text imitating our attribution heading | presented as whole | presented as whole |
| M02 | intact | link names a different account than the author | presented as whole | presented as whole |
| T01 | intact | thread from root, contiguous and numbered 4/4: not complete, search can miss an unnumbered reply | flagged (unknown) | presented as whole |
| T02 | intact | thread from a middle post | flagged (unknown) | presented as whole, text missing |
| T06 | intact | author reply to someone else is outside the self-thread | flagged (unknown) | presented as whole |
| T07 | intact | author thread with a branch | flagged (unknown) | presented as whole |
| T08 | intact | author's thread inside another author's conversation | flagged (unknown) | presented as whole |
| T12 | intact | author's side chain under a reply to someone else is excluded | flagged (unknown) | presented as whole |
| T13 | intact | linked post is on the author's side chain, not the main thread | flagged (unknown) | presented as whole |
| T20 | intact | next_token followed by an empty page (seen live 2026-12-10) is not truncation | flagged (unknown) | presented as whole |
| T23 | intact | side-chain link whose missing parent a lookup finds | flagged (unknown) | presented as whole, text missing |
| T26 | intact | a lookup finds the post search missed, so the gap closes | flagged (unknown) | presented as whole, text missing |
| T29 | intact | a post repeated across search pages is not a branch | flagged (unknown) | presented as whole, text missing |
