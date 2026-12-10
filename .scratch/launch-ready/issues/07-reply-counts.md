# Use per-post reply counts to let a thread be complete again
Status: needs-triage
Type: research

Thread scope can't be complete (ADR 0002, 2026-12-10 amendment): search can miss a reply nothing points to. If
`public_metrics.reply_count` were requested (`POST_FIELDS` in `packages/core/src/sources.ts` doesn't ask for it), a
post whose author-reply count equals the self-replies found would rule that out. Check: does reply_count count all
replies or only visible ones, is it fresh, what does it cost, and does it change any live audit result.
