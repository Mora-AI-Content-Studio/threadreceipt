// FxTwitter (api.fxtwitter.com/2/status/{id}) mapped into the slice of the X API v2 shape the core reads (ADR 0010).
// The source hands over FxTwitter's raw JSON; this is the only place that reads it. What FxTwitter can't tell us is
// said, never defaulted: every result carries third_party_unverified (at most "Not verified") and edits_not_checked.
import { type ApiMedia, ApiPost, type ApiUser } from './api.ts'
import type { Hint, Reason } from './reasons.ts'

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const ID = /^\d{1,20}$/

export type FxFetched =
  | { ok: true; post: ApiPost; users: ApiUser[]; posts: ApiPost[]; media: ApiMedia[]; hints: Hint[]; reasons: Reason[] }
  | { ok: false; reason: Reason }

const CONTENT_TYPE: Record<string, string> = { mp4: 'video/mp4', m3u8: 'application/x-mpegURL' }

/** A post's own media (`media.all`); mosaics (FxTwitter's combined preview images) are not media and are skipped. */
function postMedia(s: Obj): ApiMedia[] {
  return arr(obj(s.media).all).flatMap((raw): ApiMedia[] => {
    const m = obj(raw)
    const id = str(m.id)
    const type = str(m.type)
    if (!id || !type) return []
    const duration = num(m.duration)
    return [
      {
        media_key: `fx_${id}`,
        type: type === 'gif' ? 'animated_gif' : type,
        url: str(m.url) ?? null,
        preview_image_url: str(m.thumbnail_url) ?? null,
        alt_text: str(m.altText) ?? str(m.alt_text) ?? null,
        width: num(m.width) ?? null,
        height: num(m.height) ?? null,
        duration_ms: duration === undefined ? null : Math.round(duration * 1000),
        variants: arr(m.formats).map((f) => {
          const o = obj(f)
          const container = str(o.container) ?? ''
          return { content_type: CONTENT_TYPE[container] ?? container, url: str(o.url), bit_rate: num(o.bitrate) }
        }),
      },
    ]
  })
}

/** An article's cover and images (`media_entities`), keyed by X's own media keys so article blocks can find them. */
function articleMedia(article: Obj): ApiMedia[] {
  return [article.cover_media, ...arr(article.media_entities)].flatMap((raw): ApiMedia[] => {
    const e = obj(raw)
    const key = str(e.media_key)
    const info = obj(e.media_info)
    if (!key) return []
    if (info.__typename === 'ApiImage') {
      return [
        {
          media_key: key,
          type: 'photo',
          url: str(info.original_img_url) ?? null,
          width: num(info.original_img_width) ?? null,
          height: num(info.original_img_height) ?? null,
        },
      ]
    }
    const variants = arr(info.variants).map((v) => {
      const o = obj(v)
      return { content_type: str(o.content_type), url: str(o.url), bit_rate: num(o.bit_rate) }
    })
    return [
      {
        media_key: key,
        type: variants.length ? 'video' : 'photo',
        url: null,
        preview_image_url: str(obj(info.preview_image).original_img_url) ?? null,
        duration_ms: num(info.duration_millis) ?? null,
        variants,
      },
    ]
  })
}

function toPost(s: Obj, media: ApiMedia[], tombstoneId?: string): unknown {
  const author = obj(s.author)
  const raw = obj(s.raw_text)
  const text = str(raw.text) ?? str(s.text) ?? ''
  // FxTwitter's facets are X's link entities: the t.co link, its expansion and the span (code points, as X counts).
  const urls = arr(raw.facets).flatMap((f) => {
    const o = obj(f)
    const [start, end] = arr(o.indices)
    return o.type === 'url' && typeof start === 'number' && typeof end === 'number'
      ? [{ start, end, url: str(o.original), expanded_url: str(o.replacement), display_url: str(o.display) }]
      : []
  })
  const entities = { urls }
  const quote = tombstoneId ? { id: tombstoneId } : obj(s.quote)
  const reply = obj(s.replying_to)
  const replyId = str(reply.post) ?? str(reply.status)
  const refs = [
    ...(str(quote.id) && ID.test(str(quote.id) as string) ? [{ type: 'quoted', id: quote.id }] : []),
    ...(replyId && ID.test(replyId) ? [{ type: 'replied_to', id: replyId }] : []),
  ]
  const own = arr(obj(s.media).all)
    .map((m) => str(obj(m).id))
    .filter((id): id is string => Boolean(id))
    .map((id) => `fx_${id}`)
  const article = obj(s.article)
  const ts = num(s.created_timestamp)
  return {
    id: str(s.id),
    text,
    author_id: str(author.id),
    created_at: ts === undefined ? undefined : `${new Date(ts * 1000).toISOString().slice(0, 19)}.000Z`,
    // A reply to the author themselves is the only reply the core uses (the in_thread hint).
    in_reply_to_user_id:
      str(reply.screen_name) && str(reply.screen_name)?.toLowerCase() === str(author.screen_name)?.toLowerCase()
        ? str(author.id)
        : undefined,
    referenced_posts: refs.length ? refs : undefined,
    ...(s.is_note_tweet === true ? { note_post: { text, entities } } : { entities }),
    attachments: {
      media_keys: own.filter((k) => media.some((m) => m.media_key === k)),
      ...(s.poll ? { poll_ids: ['fx'] } : {}),
    },
    ...(s.article
      ? {
          article_title: { title: str(article.title) },
          article: {
            title: str(article.title),
            preview_text: str(article.preview_text),
            content: article.content,
            cover_media: str(obj(article.cover_media).media_key),
            media_entities: arr(article.media_entities)
              .map((e) => str(obj(e).media_key))
              .filter(Boolean),
          },
        }
      : {}),
  }
}

function toUser(a: Obj): ApiUser[] {
  const id = str(a.id)
  return id && ID.test(id) ? [{ id, name: str(a.name), username: str(a.screen_name) }] : []
}

/** One FxTwitter response for post `id`. A repost resolves to the original, which is shown with a hint. */
export function fromFx(status: number, body: unknown, id: string): FxFetched {
  const b = obj(body)
  const code = num(b.code) ?? status
  // FxTwitter's 404 can't tell deleted from protected, age-gated or its own failure; 400 is an ID it won't accept.
  if (code === 404 || code === 400) return { ok: false, reason: 'not_found_unconfirmed' }
  const s = obj(b.status)
  if (status !== 200 || !str(s.id)) return { ok: false, reason: 'third_party_failed' }
  // FxTwitter marks a deleted or withheld quote as a tombstone: keep the reference, so the core reports the quoted post
  // as unavailable instead of mapping an empty, authorless post.
  const rawQuote = obj(s.quote)
  const tombstone = rawQuote.type === 'tombstone'
  const q = tombstone ? {} : rawQuote
  const media = [...postMedia(s), ...articleMedia(obj(s.article)), ...postMedia(q), ...articleMedia(obj(q.article))]
  const post = ApiPost.safeParse(toPost(s, media, tombstone ? str(rawQuote.id) : undefined))
  const quoted = str(q.id) ? ApiPost.safeParse(toPost(q, media)) : null
  if (!post.success || (quoted && !quoted.success)) return { ok: false, reason: 'third_party_failed' }
  const repost = post.data.id !== id
  if (repost && !obj(s.reposted_by).screen_name) return { ok: false, reason: 'third_party_failed' }
  return {
    ok: true,
    post: post.data,
    users: [...toUser(obj(s.author)), ...toUser(obj(q.author))],
    posts: quoted?.success ? [quoted.data] : [],
    media,
    hints: repost ? ['edits_not_checked', 'repost_original_shown'] : ['edits_not_checked'],
    reasons: ['third_party_unverified'],
  }
}
