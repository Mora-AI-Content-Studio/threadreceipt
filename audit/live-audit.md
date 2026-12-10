# Live audit, 2026-12-10

Real public posts through the official X API. Raw responses are in `artifacts/live-raw/` (git-ignored).

| Case | What | Scope | Status | Reasons | Items | Requests | Replay |
|---|---|---|---|---|---|---|---|
| O1 | short post | post | partial | media_not_included | 1 | 1 | same |
| L1 | long post (note_post) | post | complete | (none) | 1 | 1 | same |
| Q1 | repost of a quote post (live type "reposted") | post | partial | text_truncated, repost_not_expanded | 1 | 1 | same |
| Q2 | quote post | post | complete | (none) | 1 | 1 | same |
| R1 | reply to another account | post | complete | (none) | 1 | 1 | same |
| P1 | thread opener, single-post scope | post | complete | (none) | 1 | 1 | same |
| T1 | thread opener, 12 posts | thread | partial | media_not_included, thread_tail_unverified | 12 | 3 | same |
| T2 | thread opener, 5 posts | thread | partial | media_not_included, thread_tail_unverified | 5 | 3 | same |
| M1 | mid-thread link (post 3 of 5) | thread | partial | media_not_included, thread_tail_unverified | 5 | 4 | same |
| M2 | last post of the thread | thread | partial | media_not_included, thread_tail_unverified | 5 | 4 | same |
| A1 | article | post | partial | article_structure_unavailable, article_text_unverified | 1 | 1 | same |
| A3 | article, official account | post | partial | article_structure_unavailable, article_text_unverified | 1 | 1 | same |
| D1 | founder's example (article) | post | partial | article_structure_unavailable, article_text_unverified | 1 | 1 | same |
| A2 | article reader link (/i/article/) | post | unavailable | article_link_needs_post_url | 0 | 0 | same |
| E1 | post that does not exist | post | unavailable | not_found | 0 | 1 | same |

## After the review fixes (replayed from the saved raw responses, no new X calls)

```
A1 partial [media_not_included, article_structure_unavailable, article_text_unverified] hints=- code=0/0ch http://CLAUDE.md:0
A2 unavailable [article_link_needs_post_url] hints=- code=0/0ch http://CLAUDE.md:0
A3 partial [media_not_included, article_structure_unavailable, article_text_unverified] hints=- code=5/1703ch http://CLAUDE.md:0
D1 partial [media_not_included, article_structure_unavailable, article_text_unverified] hints=- code=7/12600ch http://CLAUDE.md:0
E1 unavailable [not_found] hints=- code=0/0ch http://CLAUDE.md:0
L1 complete [] hints=- code=0/0ch http://CLAUDE.md:0
M1 partial [media_not_included, thread_tail_unverified] hints=- code=0/0ch http://CLAUDE.md:0
M2 partial [media_not_included, thread_tail_unverified] hints=- code=0/0ch http://CLAUDE.md:0
O1 partial [media_not_included] hints=- code=0/0ch http://CLAUDE.md:0
P1 complete [] hints=- code=0/0ch http://CLAUDE.md:0
Q1 partial [text_truncated, repost_not_expanded] hints=- code=0/0ch http://CLAUDE.md:0
Q2 complete [] hints=- code=0/0ch http://CLAUDE.md:0
R1 complete [] hints=- code=0/0ch http://CLAUDE.md:0
T1 partial [media_not_included, thread_tail_unverified] hints=- code=0/0ch http://CLAUDE.md:0
T2 partial [media_not_included, thread_tail_unverified] hints=- code=0/0ch http://CLAUDE.md:0
```

A fresh Opus reviewer read every raw response (2026-12-10): **0 false completes**. Its findings (article code blocks and media not reported, auto-linked words gaining http://, the in-thread hint on a reply to someone else) are fixed above. All 15 results replay identically from the saved responses.
