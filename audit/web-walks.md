# Competitor website walks

Run 2026-12-09 with gstack's headless browser (no cookies, no login, no payment), viewport 1440x900.
Inputs: the public X Article `https://x.com/addyosmani/status/2128026328871952420` and a post ID that does not exist,
`https://x.com/XDevelopers/status/1`. Screenshots in `audit/screens/`. Evidence type: measured. Post text was viewed,
not stored.

| Site | Steps to a result | Time | Output | Completeness or provider disclosure | Missing post |
|---|---|---|---|---|---|
| mdfromx.com (x-md) | Paste URL, "Get Markdown" opens the swapped URL in a new tab (or swap the host by hand) | under 1 s (cached) | Markdown in the browser; article headings and bold kept | Labels each item `Post 1/11`, `Reply 2/11`. Ten replies by other accounts are appended to the author's article by default. No status, no warnings in the body | RFC 9457 JSON: "Post not found via syndication API", with a resolution hint |
| xtracticle.com | Paste URL, "Extract" | about 2 s | Rendered article with Markdown, PDF, EPUB, ZIP and text downloads; word count and read time | States "fetches the public post on demand through the FxTwitter API". No status | "Could not fetch this post. It may be deleted, age-restricted, or from a private account", plus archive search links and an upsell |
| tweet.md | Demo runs only on the site's own fixed examples; real posts need credits | not run | Markdown | Pricing: $7 per 200 credits, 1 credit per post | not run (paid) |
| threadreaderapp.com | Search box or mention the bot | not run | HTML unroll pages | n/a | n/a |

## What this means for our site

- The free sites are fast and polished, and they get their speed and price from FxTwitter.
- None tells the reader whether the result is the whole source. x-md's default mixes other people's replies into an
  article, which an agent can misread as part of the article.
- The bar for our interface: Xtracticle's error page (plain reason plus a next step) and x-md's per-item labels,
  without the upsells and without mixing scopes.
