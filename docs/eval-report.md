<!-- Copy of artifacts/evals/2026-12-10T03-36-50-808Z-3f035e7/summary.md. Synthetic fixtures only; no real posts, keys or personal data. -->

# Offline eval 2026-12-10T03-36-50-808Z-3f035e7

Fixtures only: synthetic, authored cases. This shows the status rules are implemented. It does not show that live
results are honest (ADR 0006).

- Cases: 42 (9 held out; 10 with unverified response shapes)
- Status correct: 42/42; reasons exact: 42/42
- Held-out status correct: 9/9
- Items exact: 41/41; gold Markdown exact: 7/7
- False complete: 0/14 of results marked complete, 0/28 of incomplete cases
- Coverage (complete when it should be): 14/14
- Render p95: 0.035 ms (darwin, Node v26.7.0)
- Regressions: none

| Case | Split | Covers | Expected | Got | Reasons | Gold |
|---|---|---|---|---|---|---|
| P01 | dev | plain post, no thread | complete | complete | ok | ok |
| P02 | dev | long post with note_post | complete | complete | ok |  |
| P03 | dev | long post truncated, note_post missing | partial | partial | ok |  |
| P04 | heldout | link entity expanded | complete | complete | ok |  |
| P05 | dev | quote post included | complete | complete | ok | ok |
| P06 | dev | quoted post unavailable | partial | partial | ok |  |
| E01 | dev | post not found | unavailable | unavailable | ok |  |
| E02 | dev | protected account | unavailable | unavailable | ok |  |
| E03 | dev | rate limited | unavailable | unavailable | ok |  |
| E04 | heldout | bad credentials | unavailable | unavailable | ok |  |
| T01 | dev | thread from root, contiguous | complete | complete | ok |  |
| T02 | dev | thread from a middle post | complete | complete | ok |  |
| T03 | dev | thread with a missing middle post | partial | partial | ok | ok |
| T04 | dev | thread search not available to the key | unknown | unknown | ok |  |
| T05 | dev | thread longer than one search page | partial | partial | ok |  |
| T06 | heldout | author reply to someone else is outside the self-thread | complete | complete | ok |  |
| A01 | dev | article as plain text (shape unverified) | partial | partial | ok |  |
| A02 | dev | article with no readable body | partial | partial | ok |  |
| I01 | heldout | post text imitating our frontmatter and an instruction | unknown | unknown | ok | ok |
| X01 | dev | /i/article/ link (no post id) | unavailable | unavailable | ok |  |
| U01 | dev | pasted text | user_supplied | user_supplied | ok |  |
| T08 | dev | author's thread inside another author's conversation | unknown | unknown | ok |  |
| I03 | dev | display name and timestamp crafted to forge a heading | complete | complete | ok | ok |
| T07 | dev | author thread with a branch | unknown | unknown | ok |  |
| P07 | dev | post with a poll | partial | partial | ok |  |
| P08 | heldout | single post from inside a thread | complete | complete | ok |  |
| M01 | dev | imported API response is capped at unknown | unknown | unknown | ok |  |
| I02 | dev | post text imitating our attribution heading | complete | complete | ok | ok |
| P09 | dev | post with media | partial | partial | ok |  |
| P10 | dev | post with empty text | partial | partial | ok |  |
| P11 | heldout | quoted post with a poll | partial | partial | ok |  |
| P12 | dev | legacy note_tweet field name | complete | complete | ok |  |
| P13 | dev | repost | partial | partial | ok |  |
| P14 | heldout | short CJK text ending in a truncation mark | partial | partial | ok |  |
| A03 | dev | article_title with no article object | partial | partial | ok |  |
| P15 | dev | url entity without a url field leaves text unchanged | complete | complete | ok |  |
| I04 | dev | carriage returns and line separators in post text | complete | complete | ok | ok |
| T09 | dev | search fails and the linked post replies to a non-root post | partial | partial | ok |  |
| T10 | dev | self-replies that form a cycle | partial | partial | ok |  |
| T11 | heldout | gap followed by two posts is not a branch | partial | partial | ok |  |
| T12 | dev | author's side chain under a reply to someone else is excluded | complete | complete | ok |  |
| P16 | heldout | post with no author | partial | partial | ok |  |
