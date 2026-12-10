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
