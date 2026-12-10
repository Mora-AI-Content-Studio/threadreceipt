# 0002. Document model and status

Status: accepted, 2026-12-09

## Context

Every audited tool can present a partial result as whole (`audit/feature-matrix.csv`). The best partial attempts
are x-reader's four-valued receipt (no structural accounting) and x-to-md's block warnings (no overall status). Our
reason to exist is that the output itself says what was and wasn't retrieved.

## Decision

A result is one versioned JSON document. Markdown is rendered from it and never built separately.

```
IngestResult {
  schemaVersion: 1
  source:   { platform: "x", requestedUrl, canonicalUrl, id, kind: "post" | "thread" | "article" }
  scope:    { requested: "post" | "thread", observed: same }
  items:    [ { id, url, author: { id, handle, name }, createdAt, role: "focal" | "thread", parentId?, blocks[] } ]
  blocks:   paragraph | heading(level) | list(ordered, depth) | quote | code(lang?) | media(ref, alt?)
            | embed(postId) | divider | unknown(type)          -- unknown blocks are kept and listed, never dropped
  coverage: { status, reasons[], expected?, received?, missing[] }
  provenance: { source: "x-api" | "import-api-json" | "user-text", fetchedAt, requests, estimatedCostUsd }
}
```

Status, in order of precedence:

| Status | Meaning | Allowed when |
|---|---|---|
| `unavailable` | Nothing in scope was retrieved | Deleted, protected, not found, no access, quota used |
| `user_supplied` | Text came from the user, not from X | Pasted text. Never upgraded to complete |
| `partial` | Something in scope is known to be missing | Unknown blocks, missing media text, thread gap, truncated text, structure unavailable |
| `unknown` | Completeness can't be determined | For example, when thread search is unavailable to the key or a search page is cut off, so later posts can't be checked |
| `complete` | Every expected element in scope is present | Source is the official API or its saved JSON, every check passed, no unknown blocks |

Every non-complete status carries machine-readable `reasons` (for example `thread_continuation_unverified`,
`unknown_block`, `article_structure_unavailable`, `note_tweet_missing`, `not_found`, `protected`, `quota_exhausted`).

The Markdown starts with YAML frontmatter holding the status, the reasons and the source. It is always the first bytes
of the output, so no source text can come before it or imitate it. In plain post text, line-leading Markdown control
sequences (`#`, `>`, code fences, list markers) are backslash-escaped, so a post can't add headings or fences to our
document. Each post body follows a fixed attribution line. (Eng review A2.)

Reason codes are one exported `as const` list in the core. The site maps each to copy through an exhaustive switch,
and the CLI's `--help` prints the list. (Eng review A3.)

## Consequences

- A thread counts as complete only when full-archive search (`/2/tweets/search/all`, open to pay-per-use per the docs) returns a contiguous self-reply chain from the root with no `next_token`; that rests on X's search index, which is stated in the output's provenance.
- `complete` is rare by design. The eval reports coverage next to false-complete rate so that
  "unknown everywhere" can't pass as success.
- Adding a status or reason is a schema change; bump `schemaVersion` on any breaking change.
