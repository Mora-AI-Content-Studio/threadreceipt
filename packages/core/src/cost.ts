// X API pay-per-use cost model (audit/primary-sources.md section 1), conservative: $0.005 per returned post and
// $0.010 per returned user. Shared by the site's spend guard and the capped audit script, so both count alike.
export const POST_USD = 0.005
export const USER_USD = 0.01
/**
 * The most one request can cost. Each returned post can bring two referenced posts (quoted, replied to) through
 * expansions, so up to 3 posts per result, each with an author, plus a fixed allowance of 10 for anything else.
 */
export function worstCaseUsd(maxResults = 1): number {
  return (3 * maxResults + 10) * (POST_USD + USER_USD)
}

/** What a response was billed, from what it returned; null when the body can't be read (charge the worst case). */
export function billedUsd(body: unknown): number | null {
  if (!body || typeof body !== 'object') return null
  const b = body as { data?: unknown; includes?: { posts?: unknown[]; tweets?: unknown[]; users?: unknown[] } }
  const posts =
    (Array.isArray(b.data) ? b.data.length : b.data ? 1 : 0) +
    (b.includes?.posts?.length ?? b.includes?.tweets?.length ?? 0)
  const users = b.includes?.users?.length ?? 0
  const usd = posts * POST_USD + users * USER_USD
  // A malformed body (lengths that aren't numbers) is unreadable: the caller charges the worst case.
  return Number.isFinite(usd) ? usd : null
}
