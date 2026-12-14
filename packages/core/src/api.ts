// The slice of the official X API response we read (names per X OpenAPI 2.175). Untrusted input: validated with
// zod, unknown fields ignored, never trusted beyond these shapes.
import { z } from 'zod'

// Values that end up outside the quoted source text (permalinks, headings) are validated strictly.
const Id = z.string().regex(/^\d{1,20}$/)
// A timestamp that isn't ISO 8601 is dropped rather than rendered.
const Timestamp = z
  .string()
  .optional()
  .transform((v) => (v && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v) ? v : undefined))

const UrlEntity = z.object({
  start: z.number().int(),
  end: z.number().int(),
  url: z.string().optional(),
  expanded_url: z.string().nullish(),
  display_url: z.string().nullish(),
})

const Entities = z.object({ urls: z.array(UrlEntity).nullish() }).nullish()

// Older responses used tweet names (referenced_tweets, note_tweet). Accept them as aliases so a renamed field is
// read, not silently treated as absent.
const aliasLegacy = (v: unknown) => {
  if (!v || typeof v !== 'object') return v
  const o = { ...(v as Record<string, unknown>) }
  if (o.referenced_posts === undefined && o.referenced_tweets !== undefined) o.referenced_posts = o.referenced_tweets
  if (o.note_post === undefined && o.note_tweet !== undefined) o.note_post = o.note_tweet
  return o
}

const ApiPostShape = z.object({
  id: Id,
  text: z.string(),
  author_id: Id.optional(),
  conversation_id: Id.optional(),
  created_at: Timestamp,
  in_reply_to_user_id: Id.optional(),
  // The live API (seen 2026-12-10) says "reposted" where the OpenAPI spec says "retweeted"; both mean a repost and
  // are read as "retweeted". Any other unknown type still fails the parse: an unread reference could hide content.
  referenced_posts: z
    .array(
      z.object({
        type: z
          .enum(['retweeted', 'reposted', 'quoted', 'replied_to'])
          .transform((t) => (t === 'reposted' ? 'retweeted' : t)),
        id: Id,
      }),
    )
    .nullish(),
  note_post: z.object({ text: z.string(), entities: Entities }).nullish(),
  entities: Entities,
  attachments: z
    .object({ poll_ids: z.array(z.string()).nullish(), media_keys: z.array(z.string()).nullish() })
    .nullish(),
  // Typed only as `object` in OpenAPI 2.175; shape unverified until the keyed test.
  article_title: z.record(z.string(), z.unknown()).nullish(),
  edit_history_post_ids: z.array(z.string()).nullish(),
  // Shape not documented by X (OpenAPI types it only as `object`). Read defensively; see ADR 0002.
  article: z.record(z.string(), z.unknown()).nullish(),
})
export const ApiPost = z.preprocess(aliasLegacy, ApiPostShape)
export type ApiPost = z.infer<typeof ApiPost>

const ApiUser = z.object({ id: Id, name: z.string().optional(), username: z.string().optional() })
export type ApiUser = z.infer<typeof ApiUser>

const Problem = z.object({
  type: z.string().optional(),
  resource_id: z.string().optional(),
  title: z.string().optional(),
})

// Media objects (OpenAPI 2.175 Media). URLs are checked again in media.ts before anything is shown.
const ApiMedia = z.object({
  media_key: z.string(),
  type: z.string().optional(),
  url: z.string().nullish(),
  preview_image_url: z.string().nullish(),
  alt_text: z.string().nullish(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  duration_ms: z.number().nullish(),
  variants: z
    .array(
      z.object({ content_type: z.string().optional(), url: z.string().optional(), bit_rate: z.number().optional() }),
    )
    .nullish(),
})
export type ApiMedia = z.infer<typeof ApiMedia>

const Includes = z
  .object({
    users: z.array(ApiUser).nullish(),
    posts: z.array(ApiPost).nullish(),
    tweets: z.array(ApiPost).nullish(),
    media: z.array(ApiMedia).nullish(),
  })
  .nullish()

export const LookupBody = z.object({ data: ApiPost.nullish(), includes: Includes, errors: z.array(Problem).nullish() })
export type LookupBody = z.infer<typeof LookupBody>

export const SearchBody = z.object({
  data: z.array(ApiPost).nullish(),
  includes: Includes,
  meta: z.object({ next_token: z.string().optional(), result_count: z.number().optional() }).nullish(),
})
export type SearchBody = z.infer<typeof SearchBody>

export const PROBLEM = {
  notFound: 'https://api.x.com/2/problems/resource-not-found',
  notAuthorized: 'https://api.x.com/2/problems/not-authorized-for-resource',
  unavailable: 'https://api.x.com/2/problems/resource-unavailable',
} as const

/** Older responses used api.twitter.com problem URLs; treat them the same. */
export function problemKind(type: string | undefined): 'not_found' | 'not_authorized' | 'resource_unavailable' | null {
  if (!type) return null
  const tail = type.split('/problems/')[1]
  if (tail === 'resource-not-found') return 'not_found'
  if (tail === 'not-authorized-for-resource') return 'not_authorized'
  if (tail === 'resource-unavailable') return 'resource_unavailable'
  return null
}
