# Round 3: /proposal prototype after the r2 fixes (uncommitted, another session)

Fresh Opus reviewer, images only, same questions. Score 8/12 (2, 2, 1, 1, 1, 1).

Fixed since r2: X mark seen in the field; header and footer present; "Example post" label read as the visitor's own
click in about 2 s; "What Claude sees" recognised as a separate made-up example.

Top findings:
1. Example content: the placeholder post reads as real clickbait under a real-looking handle, and the fetched scenario's
   article body says "Today the tool stops at the link and reports the body as missing" under a green tick.
2. Status: "Partial · 1 missing" with every row ticked took about 10 s to tie to the image row. Blue reads as info.
   The same blue "!" marks an expected limit (image as link) and lost data (article not returned).
3. Two examples, a partial result then a complete one, read as a contradiction. Merge them, move them, or head the
   second "Example output (not your link)".
4. "Why use it" still has to be pieced together, and the cost line raises "does the site cost me anything?".
5. Phone: code still clips with no scroll cue; the heading sits tight against the result card; the pill wraps alone.

Fact check (this session, not the reviewer): "about half a cent per post" understates cost. packages/core/src/cost.ts
prices $0.005 per post plus $0.010 per user returned, so a single post with its author is about 1.5 cents.
