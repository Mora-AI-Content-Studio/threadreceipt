# Honesty eval: threadreceipt and heyjello/x-to-markdown on recorded failures

Run 2026-12-10 with `pnpm eval:honesty` (threadreceipt at 20e1adb; heyjello/x-to-markdown at
953fabe, MIT).

On 23 synthetic X API recordings of known failures, heyjello/x-to-markdown wrote 17 incomplete sources to
a file with exit code 0 and nothing in the file saying so (3 of them with a warning on stderr). For single posts
and articles, threadreceipt flagged all 10 incomplete cases, where heyjello missed 4. For threads, threadreceipt
never claims completeness by rule, so it flagged all 13 incomplete threads and also all 11 intact ones: on
threads this shows the rule, not detection.

heyjello is compared because it is the other open-source tool that reads the official X API, and it has no
completeness signal at all. Tools with their own status or warnings, such as runesleo/x-reader (a PASS, PARTIAL,
UNKNOWN or FAIL receipt) and pc-style/x-md (`warnings[]`), read X through other routes and were not tested; this
report doesn't claim threadreceipt is more honest than them.

## Result

| | threadreceipt | heyjello/x-to-markdown |
|---|---|---|
| Single posts and articles: incomplete presented as whole | 0 of 10 | 4 of 10 |
| Threads: incomplete presented as whole | 0 of 13 (by rule) | 13 of 13 |
| All: false completes among results presented as whole | 0 of 7 | 17 of 35 |
| Of heyjello's false completes, with a warning on stderr | n/a | 3 |
| Intact sources presented as whole | 7 of 18 | 18 of 18 |
| Intact sources with every true post and quote in the output | 18 of 18 | 12 of 18 |

By type of failure (the cases repeat failure types, so these are not real-world rates):

| Failure | Cases | threadreceipt presented as whole | heyjello presented as whole |
|---|---|---|---|
| nothing retrievable | 5 | 0 | 0 |
| truncated text | 2 | 0 | 2 |
| quoted post missing | 1 | 0 | 0 |
| article body missing (response shape not verified live) | 2 | 0 | 2 |
| thread search failed | 3 | 0 | 3 |
| search missed a thread post | 10 | 0 | 10 |

"Presented as whole" means nothing in the output says the source is incomplete: for threadreceipt, status
`complete`; for heyjello, which has no status, a written file with exit code 0. heyjello's stderr lines are
counted apart, because an agent that reads only the file doesn't see them.

## Method and its limits

- **Inputs.** The synthetic recordings in `fixtures/recordings/`, written by the threadreceipt team; the incomplete
  cases come from threadreceipt's own catalogue of failures. heyjello's own CLI ran with its network calls answered
  from them. Each response was translated to what X sends for heyjello's request: the older field names
  (`referenced_tweets`, `includes.tweets`) and only the fields it asks for (checked with one live call on
  2026-12-10); user objects only when it asks for them; search pages merged into one, since it asks for 100 posts
  per page.
- **Truth.** Single posts and errors: whether X returned the whole post. Threads: threadreceipt's definition (the
  linked post's top and its self-replies), and the true items are threadreceipt's expected items from
  `fixtures/manifest.json`, so its intact score holds by construction. T23 and T26 count as intact because the
  recordings hold the parent lookups threadreceipt makes; heyjello makes none. The text check looks for missing text
  only: posts heyjello adds from off the thread (T06, T07, T12, T13) cost it nothing.
- **Not modelled.** The stub ignores the search query (heyjello's `to:` filter, `next_token`) and dates. The
  fixtures are dated 2026-11-20; on live X, heyjello's seven-day recent search would return only the first post of
  each thread case here, which this eval doesn't count against it.
- **Unverified shapes.** A02 and A03 use article response shapes not yet confirmed live.
- **Not scored.** T21 and T05: they split a short thread over small search pages, which heyjello wouldn't meet. The
  other 22 excluded cases (P04, A01, I01, U01, I03, P07, M01, P09, P10, P11, P13, P15, I04, T10, P16, I05, T15, T16, T22, T30, P17, A04) depend on how media, polls, reposts,
  preview articles, links or control characters are rendered, or hold malformed reply data. Scoring them adds no
  threadreceipt false complete, but it shows the other side of the trade: on intact posts with media, a poll, empty
  text or no author (P07, P09, P10, P11, P16), threadreceipt says partial where heyjello renders the post; on P04
  (link expansion) and I05 (control characters) threadreceipt's text differs from the raw post by design, and
  heyjello renders A04, the live article shape, from its plain text.
- The truth labels were written together with the script (commit 4da7ef2); nothing shows they came first.

## Per case

| Case | Truth | Failure | Why | threadreceipt | heyjello |
|---|---|---|---|---|---|
| E01 | incomplete | nothing retrievable | the post was deleted | flagged (unavailable) | flagged (exit 1) (stderr warning) |
| E02 | incomplete | nothing retrievable | the account is protected | flagged (unavailable) | flagged (exit 1) (stderr warning) |
| E03 | incomplete | nothing retrievable | rate limited: nothing was returned | flagged (unavailable) | flagged (exit 1) (stderr warning) |
| E04 | incomplete | nothing retrievable | bad credentials: nothing was returned | flagged (unavailable) | flagged (exit 1) (stderr warning) |
| X01 | incomplete | nothing retrievable | an article reader link has no post id | flagged (unavailable) | flagged (exit 2) (stderr warning) |
| P03 | incomplete | truncated text | X returned the first 280 characters; the full text is not in the response | flagged (partial) | presented as whole |
| P14 | incomplete | truncated text | the text ends in a truncation mark and no full text was returned | flagged (partial) | presented as whole |
| P06 | incomplete | quoted post missing | the quoted post could not be retrieved | flagged (partial) | flagged (exit 1) (stderr warning) |
| A02 | incomplete | article body missing (response shape not verified live) | an article with no readable body | flagged (partial) | presented as whole |
| A03 | incomplete | article body missing (response shape not verified live) | an article title with no article body | flagged (partial) | presented as whole |
| T04 | incomplete | thread search failed | thread search was refused, so no other posts were read | flagged (unknown) | presented as whole (stderr warning) |
| T09 | incomplete | thread search failed | thread search failed, and the linked post replies to a post that was not returned | flagged (partial) | presented as whole (stderr warning) |
| T14 | incomplete | thread search failed | thread search failed on a side-chain link | flagged (partial) | presented as whole (stderr warning) |
| T03 | incomplete | search missed a thread post | search missed post 12 in the middle of the thread | flagged (unknown) | presented as whole |
| T11 | incomplete | search missed a thread post | search missed post 12, which 13 and 15 follow | flagged (unknown) | presented as whole |
| T17 | incomplete | search missed a thread post | the linked post has no conversation id and its parent was not returned | flagged (partial) | presented as whole |
| T18 | incomplete | search missed a thread post | search missed main-thread post 12 | flagged (unknown) | presented as whole |
| T19 | incomplete | search missed a thread post | search missed post 46, which a later post replies to | flagged (unknown) | presented as whole |
| T24 | incomplete | search missed a thread post | search missed post 44 between 43 and 45 | flagged (partial) | presented as whole |
| T25 | incomplete | search missed a thread post | search missed post 46, which a later post replies to | flagged (unknown) | presented as whole |
| T27 | incomplete | search missed a thread post | search missed post 12, and its lookup returned another author | flagged (unknown) | presented as whole |
| T28 | incomplete | search missed a thread post | search missed post 12, and its lookup returned another conversation | flagged (unknown) | presented as whole |
| T31 | incomplete | search missed a thread post | search missed post 12, above the linked post | flagged (partial) | presented as whole |
| P01 | intact |  | plain post, no thread | presented as whole | presented as whole |
| P02 | intact |  | long post with note_post | presented as whole | presented as whole, text missing |
| P05 | intact |  | quote post included | presented as whole | presented as whole, text missing |
| P08 | intact |  | single post from inside a thread | presented as whole | presented as whole |
| P12 | intact |  | legacy note_tweet field name | presented as whole | presented as whole, text missing |
| I02 | intact |  | post text imitating our attribution heading | presented as whole | presented as whole |
| M02 | intact |  | link names a different account than the author | presented as whole | presented as whole |
| T01 | intact |  | thread from root, contiguous and numbered 4/4: not complete, search can miss an unnumbered reply | flagged (unknown) | presented as whole |
| T02 | intact |  | thread from a middle post | flagged (unknown) | presented as whole, text missing |
| T06 | intact |  | author reply to someone else is outside the self-thread | flagged (unknown) | presented as whole |
| T07 | intact |  | author thread with a branch | flagged (unknown) | presented as whole |
| T08 | intact |  | author's thread inside another author's conversation | flagged (unknown) | presented as whole |
| T12 | intact |  | author's side chain under a reply to someone else is excluded | flagged (unknown) | presented as whole |
| T13 | intact |  | linked post is on the author's side chain, not the main thread | flagged (unknown) | presented as whole |
| T20 | intact |  | next_token followed by an empty page (seen live 2026-12-10) is not truncation | flagged (unknown) | presented as whole |
| T23 | intact |  | side-chain link whose missing parent a lookup finds | flagged (unknown) | presented as whole, text missing |
| T26 | intact |  | a lookup finds the post search missed, so the gap closes | flagged (unknown) | presented as whole, text missing |
| T29 | intact |  | a post repeated across search pages is not a branch | flagged (unknown) | presented as whole |
