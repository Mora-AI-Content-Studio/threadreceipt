# Architecture comparison

Part 1 traces how the main competitors turn a URL into Markdown (code read at pinned SHAs). Part 2, written in
Phase 2, compares the layouts we could build.

## Part 1: competitor dataflows

### x-md (`pc-style/x-md@2fc67fd`)

```
URL ──parseStatusUrl (STATUS_PATH regex; status URLs only)
    ──withCache(post-snapshot key v7, TTL 3600 s, shared across callers)
        └─fetchPosts (lib/tweet-fetch.ts)
             FxTwitter /2/thread ──fail──▶ FxTwitter /2/status ──fail──▶ syndication CDN
                                                            ──fail──▶ Context.dev ──▶ Firecrawl (if keys set)
    ──renderSnapshot: warnings[] only for thread cap or non-FxTwitter source
    ──renderThreadMarkdown (Post/Reply labels, Source lines) ──▶ Markdown body or JSON {markdown, posts, warnings}
```

- Coupling: provider chain, cache, quotas, analytics and rendering live in one `lib/` of about 22k lines, deployed
  on Vercel with Redis.
- Error semantics: typed `ConvertError` with code and HTTP status, RFC 9457 bodies. Degradations that keep the
  FxTwitter source label produce no warning, for example the thread outage (`lib/tweet-fetch.test.ts`).
- Tests: 68 Vitest files with mocked upstreams. `bench/` measures latency and import throughput, not fidelity.

### heyjello/x-to-markdown (`953fabe`)

```
URL ──parse ──X API v2 /2/tweets/:id (bearer) ──[recent search conversation_id, 7 days] ──render ──file
```

- About 830 lines, one author, official API only. Articles use `article.plain_text`, so structure is lost. No status.

### mijomajic/x-to-md (`655c0b0`)

```
URL ──FxTwitter /2/status or /2/thread ──parsePostResponse (same-author filter, focal check)
    ──markdown.ts (Draft.js blocks, entities, UTF-16 ranges) ──{schemaVersion, ok, kind, markdown, warnings[]}
```

- Best article renderer and warning model seen. Weakness: a failed thread check silently returns `kind: "post"`.

### runesleo/x-reader (`0c7a128`)

```
URL ──tiers: oEmbed+FxTwitter probe ─▶ FxTwitter ─▶ Jina (articles) ─▶ Jina ─▶ Playwright session
    ──evidence.build_receipt ──{status: PASS|PARTIAL|UNKNOWN|FAIL, reason_code, components{...}}
```

- Best status model seen. Weakness: it does not fetch threads or parse article blocks, so the receipt describes
  text, not structure.

### Pattern across all of them

Every tool mixes three concerns: retrieval (which source answered), normalisation (what blocks exist) and claims
(what the output says about itself). None keeps an explicit record of what was expected against what was received.
The gap we would fill sits between normalisation and rendering: a coverage step that compares the expected scope
(posts in the thread, blocks in the article) with what was retrieved, and puts the result in both the Markdown and
the JSON.

## Part 2: our options

Written in Phase 2, after `docs/discovery-decision.md`.
