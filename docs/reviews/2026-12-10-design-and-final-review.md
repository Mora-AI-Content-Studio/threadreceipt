# Design review and final-diff review, 2026-12-10

## Fresh design review (Sonnet, all captures, Arc checklist)

No P0. Two P1, both fixed and re-captured:

| # | Finding | Resolution |
|---|---|---|
| P1 | Input error captured with no message under the field | Captures now use reduced motion, so Arc renders each settled state; the e2e waits for the message text. The message shows in every input-error capture. |
| P1 | Disabled Convert in dark barely reads as disabled, and the disabled state is unexplained | Convert is always enabled. An empty field gives "Paste an X post link, like https://x.com/name/status/123." (e2e test added). |
| P2 | Icons in rounded tiles on empty states | Kept: the tile is Arc EmptyState's own design (it draws a folder when no icon is passed). The specific icons say more than the default. |
| P2 | Partial alert with blank space | Mid-animation capture; settled with reduced motion. |
| P2 | Long Markdown lines scroll sideways inside the code block | Deferred: Arc's code block has no wrap option and its internals aren't restyled. The reasons are also in the alert above it. |
| P2 | Chips under 44px on phone captures | Captures aren't taken in touch mode. On coarse pointers `--control-height-sm` is 44px; the a11y touch-target test checks it. Selection also shows a check mark. |
| P2 | Footer wording "shown as quoted data" | Now "Post text is quoted word for word." |
| P2 | Headline claim, theme switch label, article reason length | Kept: founder-approved headline; Arc ThemeSwitch's own label; one reason per cause. |

## Fresh Opus review of the final diff (a1da01a..HEAD)

No critical. Every finding fixed, test first:

| Severity | Finding | Resolution |
|---|---|---|
| high | The site's search wrapper dropped the page token, so follow-up pages re-fetched page 1 | Token forwarded (`apps/web/lib/live.ts`); test checks it reaches X |
| medium | Article code blocks double-fenced: X's `content` is already the author's fenced Markdown (or a table), and "none" became a language label | Blocks are now the author's Markdown kept verbatim inside the quote (`type: 'markdown'`); test uses the real A3 and D1 shapes; replay of the live responses shows no doubled fences or "none" labels |
| medium | The http:// swap also dropped a scheme the author typed with a path | Swap only for a bare host-like word (no `/`, `?`, `#`); test added |
| low | Enable script wrote the token to a temp file; parsed only double quotes | Token piped over stdin, quotes, CR and `export` handled, spaces or comments refused |
| low | Live audit script had no spend cap | $2 cap with the shared worst-case model |
| low | `in_thread` hint needs `in_reply_to_user_id` | Accepted: a hint only |

## Second round

**Fresh Opus re-review of be9a063:** no critical or high open; all five earlier findings fixed. Two follow-ups, fixed:
auto-linked bare words with a path (`github.com/foo`) now show as typed (X stores a typed `http://` link the same way,
so that rare case loses its scheme; the API can't tell them apart), and zero-width characters that can hide text
(U+200B, U+200C, U+2060, U+FEFF) are shown as `[U+XXXX]`; the emoji joiner stays. `bash -x` would print the token in
the enable script: opt-in only, noted.

**Second fresh design review (Opus):** no P0; three P1, fixed and re-captured:

| # | Finding | Resolution |
|---|---|---|
| P1 | A loading ring and overlapping ".md/.json" labels left on buttons after a convert | Capture timing: captures now wait until no button is busy and each shows one label (`e2e/settle.ts`); the wait never timed out, so nothing is stuck in the page |
| P1 | Live-off and budget-used point to the CLI with no way to reach it | Both now link "How to use the command-line tool" (README section); e2e checks the link |
| P1 | A temporary X error looks like a deleted post, with no retry | Title "X didn't answer, so nothing was retrieved" and a Try again button (e2e checks both) |
| P2 | No phone or dark JSON capture | Added |
| P2 | Checkbox inset, badge dots, "Post" summary on unavailable, copy-button placement, phone headline wrap, code weight | Deferred polish, listed here |

## Third round (fresh Opus design review)

No P0. One P1, fixed: in "Thread with a gap" the `thread_tail_unverified` text said the author "did not number the last
post" while the last post shown reads 4/4 (the check is right: 3 of 4 posts were found). The text now reads "the
author's numbering (for example 5/5) does not confirm that the last one was retrieved", true in both cases; the
thread logic is unchanged (repair limit). Gold `fixtures/gold/T03.md` updated for that sentence only. P2s taken: the
X-error title now "X returned an error" (no longer contradicts its reason), the empty state's body is "Or pick a sample
above.", and a light phone JSON capture was added. Deferred P2: the Convert button's post-click shade, the "Thread
search failed" sample ticking the thread option, a longer long-post sample.

## Fourth round (fresh Opus design review, all 58 captures)

**No P0 or P1.** The reviewer checked each status explanation against what the screen shows and found every one true.
Deferred P2: lead the empty state with the samples when live is off; the partial article's alert title for a reason
that is only "not checked"; "Article · 1 post"; the X-error title repeats its reason; empty JSON arrays show expand
arrows. The preview capture was retaken from the latest preview (it holds a real post, so it stays git-ignored).

## Fourth fix round (round 4's P2s)

Fixed: with live off, the empty state leads with the samples ("Pick a sample to see its Markdown"); an X error's
title ("Nothing came back this time") no longer repeats its reason; the summary line shows a post count only for
threads, and names the post ID when nothing was retrieved. Left as is: expand arrows on empty JSON arrays (Arc
JsonViewer internals), the partial article's alert title (the status is partial for a known loss).
