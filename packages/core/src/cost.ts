// X API pay-per-use cost model (audit/primary-sources.md section 1), conservative: $0.005 per returned post and
// $0.010 per returned user. Shared by the site's spend guard and the capped audit script, so both count alike.
export const POST_USD = 0.005
export const USER_USD = 0.01
/** Expansions can add referenced posts and their authors; allow up to this many of each per request. */
const EXPANSION_ALLOWANCE = 10

/** The most one request can cost: every post it could return, each with its author, plus expansions. */
export function worstCaseUsd(maxResults = 1): number {
  return (maxResults + EXPANSION_ALLOWANCE) * (POST_USD + USER_USD)
}

/** What a response was billed, from what it returned; null when the body can't be read (charge the worst case). */
export function billedUsd(body: unknown): number | null {
  if (!body || typeof body !== 'object') return null
  const b = body as { data?: unknown; includes?: { posts?: unknown[]; tweets?: unknown[]; users?: unknown[] } }
  const posts =
    (Array.isArray(b.data) ? b.data.length : b.data ? 1 : 0) +
    (b.includes?.posts?.length ?? b.includes?.tweets?.length ?? 0)
  const users = b.includes?.users?.length ?? 0
  return posts * POST_USD + users * USER_USD
}
