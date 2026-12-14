# 0008: Two analytics tools, Google only after consent

Date: 2026-12-13. Status: accepted.

## Context

The public site needs visit counts. The site has no custom domain yet, so analytics must work on `threadreceipt.vercel.app`.
Google Analytics gives history and links to Google's other tools but needs consent in some regions. Vercel Web Analytics
sets no cookies and is billed per event on Pro ($0.03 per 1K events).

## Decision

- Vercel Web Analytics (`@vercel/analytics`) runs for every visitor. It needs no banner. Pasted links never reach the
  URL (conversion is a server action), so nothing needs redacting.
- Google Analytics 4 loads only after the visitor presses Accept in the cookie banner. Declining loads nothing from
  Google. The choice is kept for 180 days in the `threadreceipt_cookie_consent` cookie.
- Both Google and the banner are off unless `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set at build time, so a fork or local
  build ships neither. The ID is public in the page source; it is still kept in the environment, not in code.
- The tag uses the measurement ID directly (`gtag`), not a Tag Manager container.

## Consequences

- Google counts only visitors who accept, so its totals are lower than Vercel's. Treat Vercel as the visit count and
  Google as the source for ads and search tools.
- Google cannot backfill. Its history starts on the first accepted visit after the variable is set.
- No Content-Security-Policy is set today. Adding one means allowing `googletagmanager.com` and the inline tag.
