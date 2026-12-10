<!-- Copy of artifacts/evals/2026-12-10T07-33-48-466Z-462b440/summary.md. Synthetic fixtures only; no real posts, keys or personal data. -->

# Offline eval 2026-12-10T07-33-48-466Z-462b440

Fixtures only: synthetic, authored cases. This shows the status rules are implemented. It does not show that live
results are honest (ADR 0006).

- Cases: 51 (10 held out; 11 with unverified response shapes)
- Status correct: 51/51; reasons exact: 51/51
- Held-out status correct: 10/10
- Items exact: 50/50; gold Markdown exact: 8/8
- False complete: 0/16 of results marked complete, 0/35 of incomplete cases
- Coverage (complete when it should be): 16/16
- Render p95: 0.033 ms (darwin, Node v26.7.0)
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
| I05 | dev | vertical tab, form feed, separators, escape and tag characters | complete | complete | ok | ok |
| M02 | dev | link names a different account than the author | complete | complete | ok |  |
| T13 | dev | linked post is on the author's side chain, not the main thread | unknown | unknown | ok |  |
| T14 | dev | side-chain link when thread search fails | partial | partial | ok |  |
| T15 | dev | cycle under the author's own root keeps the root chain | partial | partial | ok |  |
| T16 | dev | reply to the author with no replied_to reference | partial | partial | ok |  |
| T17 | dev | mid-thread self-reply with no conversation_id | partial | partial | ok |  |
| T18 | heldout | side-chain link while search also missed a main-thread post | unknown | unknown | ok |  |
| T19 | dev | numbered side chain plus a self-reply to a post search missed | unknown | unknown | ok |  |
