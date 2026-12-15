# 0010: FxTwitter first, the official X API as fallback; images and video come back as links

Date: 2026-12-13. Status: accepted, founder's decision 2026-12-13 ("I don't think we need to keep only the official
API", "if we're pulling an article, it should be coming through with images"; FxTwitter is fine to use; keep "never
cookies"; results must say which source they came from; media keeps a result partial).

## Context

- Every conversion paid X: about 1.5 cents for a post and 3 cents for a quote post, and up to 80 cents for a thread.
  The CLI and plugin need the user's own paid X developer account, which is a big ask for open-source software.
- Images and video never came back: the query didn't request media, so every post with media said
  `media_not_included`. Articles came back as flat `plain_text` (`article_structure_unavailable`).
- FxTwitter (FxEmbed, MIT, https://github.com/FxEmbed/FxEmbed; API `https://api.fxtwitter.com/2/status/{id}`) is
  free, needs no key, allows about 1,000 requests a minute per IP and can be self-hosted. It is widely used by
  post readers and embed services. It is unofficial: X can break it at any time.
- Parity check, 2026-12-13, free (scratchpad script; official side from `artifacts/live-raw/`, the 2026-12-10 live
  audit): on 11 real posts, the text matched the official API character for character on 10 (links and whitespace
  ignored), along with the author, the quoted post and the media count. Both articles matched exactly (18,008 and
  5,906 characters). The 11th was a repost: FxTwitter returns the original post in full, where the official API
  returns a cut-off "RT @…" text. FxTwitter also returns what the official API doesn't: the article as structured
  blocks (headings, lists, inline images), media URLs, video formats and an unrolled-thread endpoint.

## Decision

Revised after a fresh design review (2026-12-13, approve with changes).

1. **Raw in, mapped in the core.** `fxTwitterSource` returns FxTwitter's raw JSON tagged `shape: 'fxtwitter'`, so
   recordings stay replayable raw data. The core maps it with `fromFx()`, which returns the X v2 shape plus an
   `unreported` list. `unreported` names every signal FxTwitter can't give: edit history, an exact reply parent, or a
   media count to check against. Each entry becomes a reason or a hint, never a silent default.
2. **Source order.** Single posts try FxTwitter first. With a token, the core falls back to X on any failure:
   network, 5xx, 429, an unrecognised shape, or a partial answer. Without a token it reports the failure plainly.
   FxTwitter's 404 is not proof the post is gone: with a token it is confirmed against X, and without one it gives
   `not_found_unconfirmed`. Its 400 (a malformed ID) is an input error. Threads keep official search, and FxTwitter's
   unrolled thread is phase 2. `--source auto|x|fxtwitter` is offered on the CLI, the MCP tool and the plugin.
3. **Status cap.** FxTwitter-only results are at most `unknown`, with `third_party_unverified`: "Read through
   FxTwitter, a free third-party reader of X; not checked against X itself." The cap lifts only when an exact parity
   set of 50 or more posts passes, comparing links and paragraph breaks and covering long posts, polls, edits,
   reposts, sensitive posts, deleted posts and quotes, and the mapper reports nothing unreported. That would be an
   amendment to ADR 0002, which still allows `complete` only for live official responses.
4. **Partial answers are explicit.** These become reasons, never defaults:
   - an article with no `content.blocks` (`article_body_missing`);
   - a long post that still ends in an ellipsis (`text_truncated`);
   - an article embed other than an image or a divider (`article_embed_not_included`).
5. **Reposts, one rule for both sources.** Show the original post, add a hint naming the reposter, and drop
   `repost_not_expanded` when the original is present.
6. **Media.**
   - `Item.media` and `QuotedPost.media` hold `{ kind: photo|video|gif, url, previewUrl, streamUrl, alt, width,
     height, duration }`. For video, `url` is the best mp4, `streamUrl` the m3u8 and `previewUrl` the thumbnail.
   - Article images become `image` blocks in place, cover first.
   - URLs are parsed with `new URL()`: https only, hostname exactly `pbs.twimg.com` or `video.twimg.com`, no
     credentials or port, re-serialized. Anything else is dropped. FxTwitter's mosaic images are skipped silently.
   - New `media_linked` (partial): "Images and video are included as links and alt text, not described." It keeps
     the founder's call that media keeps a result partial. `media_not_included` stays for media that couldn't be
     listed.
   - The official source requests media in the same call.
7. **Render contract.** Alt text and image captions stay inside the quote. An image renders as one fixed top-level
   line, `Image: <https://pbs.twimg.com/...>`, and a video as `Video: <...>`. Hostile alt-text and URL fixtures test
   it. Headings and list items from article blocks are quoted text, never Markdown headings.
8. **Security.** The X token lives only in `xApiSource`. A test proves FxTwitter requests carry no `Authorization`
   header. FxTwitter requests use `redirect: 'error'` and a timeout. Its host is fixed, with http localhost allowed
   only for tests.
9. **The site.** FxTwitter calls go through the kill switch and per-IP limit, and spend no budget. The budget is
   reserved only for an X fallback. When the budget is spent, the FxTwitter result is returned with its reasons,
   not the page-level "budget used" state.
10. **The promise, worded honestly.** The old line was "Official X API only." The new one: "Reads public posts
    through FxTwitter, a free open-source service that reads X for us, and through the official X API when you add
    a token. Never your cookies or login." This supersedes the earlier ruling against FxTwitter in
    docs/discovery-decision.md. The risks: FxTwitter depends on X tolerating it, it may serve cached answers, and
    every read reaches a third party. The README and SECURITY say so.

## Consequences

- Most conversions cost nothing, and the open-source tools work without an X account.
- An unofficial dependency: if FxTwitter breaks, results fall back to X (or say plainly that a token is needed). The
  parity script and CI fixtures catch shape drift.
- The plugin's declared host list grows from `api.x.com` to two hosts. Re-check `docs/claude-plugin-requirements.md`.

## Implemented (2026-12-13)

- Core: `fxTwitterSource` and `pickSources` (`sources.ts`), the mapper `fromFx` (`fx.ts`), media links (`media.ts`),
  structured article blocks (`posts.ts`), the fallback (`ingest.ts`), media and structure in the Markdown
  (`render.ts`). The official query now asks for media (`attachments.media_keys`, `article.cover_media`,
  `article.media_entities`, `media.fields`).
- Transports: the CLI (`--source auto|x|fxtwitter`, token optional), the local MCP server and the plugin (token
  optional, `userConfig.required: false`), and the site (FxTwitter first and unmetered; the X fallback stays behind
  the kill switch, per-address limit and budget).
- Evals: fixtures F01 to F10 in FxTwitter's real shape and V01 (official media), with gold Markdown for F02, F03,
  F08, F10 and V01; every FxTwitter fixture also runs through `fxTwitterSource` against a stand-in, which checks that
  no Authorization header reaches FxTwitter. `audit/scripts/source-parity.mjs` compares FxTwitter with saved official
  responses at two levels, raw fields and the whole pipeline: 13 of 13 match. Two notes it records: X's article
  `plain_text` moves code blocks out of place where FxTwitter keeps them in order, and older saved official responses
  lack the quoted author.
- Not done: FxTwitter's thread endpoint (done by ADR 0011, 2026-12-14: threads need no token), and the 50-post exact-parity bar that would let
  FxTwitter results reach `complete` (point 3).

## Open risk

The Claude plugin directory's policy 3.F says developers must own or control the endpoints their software connects
to. That already applied to `api.x.com`; FxTwitter is a second host the plugin doesn't control. Both are disclosed
in the plugin README (Data and cost). If the directory objects, `--source x` behaviour can become the plugin's
default without changing the core.

