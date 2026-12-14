// Turns validated API posts into items. Owns: which text is the post's text, link expansion, quotes and articles.
import type { ApiMedia, ApiPost, ApiUser } from './api.ts'
import { postUrl } from './identity.ts'
import { toMedia } from './media.ts'
import type { Reason } from './reasons.ts'
import type { Author, Block, Item, Media, QuotedPost } from './types.ts'

// Long posts come back truncated in `text` with the full text in `note_post`. Any text ending in the truncation mark
// without a note_post counts as truncated: a false "partial" is acceptable, a false "complete" is not. Length isn't
// used, because X counts CJK characters double.
const TRUNCATION_MARK = /…\s*$/u
const MAX_EXPANDED_URL = 2048

export function authorOf(post: ApiPost, users: readonly ApiUser[]): Author {
  const user = users.find((u) => u.id === post.author_id)
  // The name stays exactly as X returned it; the Markdown byline makes it safe (render.ts).
  const name = user?.name || null
  const handle = user?.username && /^[A-Za-z0-9_]{1,15}$/.test(user.username) ? user.username : null
  return { id: post.author_id ?? '', name, handle }
}

/** Replace t.co links with their expanded URL. Entity offsets count Unicode code points. */
function expandLinks(
  text: string,
  urls: readonly {
    start: number
    end: number
    url?: string | undefined
    expanded_url?: string | null | undefined
    display_url?: string | null | undefined
  }[],
): string {
  const chars = Array.from(text)
  const sorted = [...urls].sort((a, b) => b.start - a.start)
  for (const u of sorted) {
    if (!u.url || !u.expanded_url || u.expanded_url.length > MAX_EXPANDED_URL) continue
    if (u.start < 0 || u.end > chars.length || u.start >= u.end) continue
    // Only replace when the range really holds the short link, so a bad offset can't corrupt the text.
    if (chars.slice(u.start, u.end).join('') !== u.url) continue
    // X turns a bare word (CLAUDE.md, github.com/foo) into a link to http://<word>; show the word. X stores a link
    // typed with http:// the same way, so that rare case loses its scheme: the API can't tell the two apart.
    const bare = u.display_url && u.expanded_url === `http://${u.display_url}`
    const typed = bare && u.display_url ? u.display_url : u.expanded_url
    chars.splice(u.start, u.end - u.start, ...Array.from(typed))
  }
  return chars.join('')
}

/** Every character any tool treats as a line break (CR, CRLF, VT, FF, U+001C to U+001E, U+0085, U+2028, U+2029)
 * becomes \n, so no splitter can find a line the renderer didn't quote. */
export function normalizeNewlines(text: string): string {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: line breaks and controls are what this matches
  return text.replace(/\r\n?|[\v\f\u001c-\u001e\u0085\u2028\u2029]/gu, '\n')
}

export function paragraphs(text: string): Block[] {
  return normalizeNewlines(text)
    .split(/\n{2,}/)
    .map((t) => t.replace(/\s+$/u, ''))
    .filter((t) => t.length > 0)
    .map((t) => ({ type: 'paragraph' as const, text: t }))
}

function postText(post: ApiPost, reasons: Reason[]): string {
  if (post.note_post?.text?.trim()) return expandLinks(post.note_post.text, post.note_post.entities?.urls ?? [])
  if (TRUNCATION_MARK.test(post.text)) reasons.push('text_truncated')
  if (!post.text.trim() && !post.attachments?.media_keys?.length) reasons.push('text_missing')
  return expandLinks(post.text, post.entities?.urls ?? [])
}

/** Checks that apply to any post we show, the linked post or a quoted one. */
function contentChecks(post: ApiPost, users: readonly ApiUser[], reasons: Reason[]): void {
  if (!post.author_id || !users.some((u) => u.id === post.author_id)) reasons.push('author_missing')
  if (post.attachments?.poll_ids?.length) reasons.push('poll_not_included')
  if (post.referenced_posts?.some((r) => r.type === 'retweeted')) reasons.push('repost_not_expanded')
}

/**
 * An article's code blocks and tables come in article.entities.code, apart from plain_text, and the API doesn't say
 * where they sat. `content` is the author's own Markdown for the block (already fenced, or a table), so it is kept
 * verbatim, after the text; article_structure_unavailable says where it went.
 */
function articleMarkdown(article: Record<string, unknown>): Block[] {
  const entities = article.entities
  const code = entities && typeof entities === 'object' ? (entities as { code?: unknown }).code : undefined
  if (!Array.isArray(code)) return []
  return code.flatMap((c): Block[] => {
    const content = c && typeof c === 'object' ? (c as { content?: unknown }).content : undefined
    return typeof content === 'string' && content.trim() ? [{ type: 'markdown', text: normalizeNewlines(content) }] : []
  })
}

/** The media a post or article lists, as links. Anything listed but unusable is reported, never dropped quietly. */
function mediaFor(keys: readonly string[], media: readonly ApiMedia[], reasons: Reason[]): Media[] {
  const out: Media[] = []
  for (const key of keys) {
    const m = media.find((x) => x.media_key === key)
    const linked = m ? toMedia(m) : null
    if (linked) out.push(linked)
    else reasons.push('media_not_included')
  }
  if (out.length) reasons.push('media_linked')
  return out
}

const mediaKeyOf = (v: unknown): string | null =>
  typeof v === 'string' && v
    ? v
    : v && typeof v === 'object' && typeof (v as { media_key?: unknown }).media_key === 'string'
      ? (v as { media_key: string }).media_key
      : null

type Draft = { type?: unknown; text?: unknown; entityRanges?: unknown }
type Entity = { type?: unknown; data?: unknown }

/** Draft.js entity maps come as an object keyed by id or as a list of { key, value }. */
function entityMapOf(raw: unknown): Map<string, Entity> {
  const map = new Map<string, Entity>()
  if (Array.isArray(raw)) {
    for (const e of raw) {
      if (e && typeof e === 'object' && 'key' in e && 'value' in e)
        map.set(String(e.key), (e as { value: Entity }).value)
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) map.set(k, v as Entity)
  }
  return map
}

const MAX_LINK = 2048

// An http(s) link with no whitespace, control or line-separator characters, so it can't break a line or a quote.
const SAFE_LINK = /^https?:\/\/[^\s\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+$/u
function safeLink(url: unknown): url is string {
  if (typeof url !== 'string' || url.length > MAX_LINK || !SAFE_LINK.test(url)) return false
  try {
    return ['http:', 'https:'].includes(new URL(url).protocol)
  } catch {
    return false
  }
}

/**
 * A block's text with each linked span followed by its link, when the link isn't already the visible text. Draft.js
 * ranges count code points; a range that isn't a whole, non-empty span inside the text is ignored, never applied.
 */
function linkedText(text: string, ranges: unknown, entities: Map<string, Entity>): string {
  if (!Array.isArray(ranges)) return text
  const chars = Array.from(text)
  const links = ranges
    .map((r) => {
      const e = entities.get(String((r as { key?: unknown }).key))
      const url = (e?.data as { url?: unknown } | undefined)?.url
      const offset = (r as { offset?: unknown }).offset
      const length = (r as { length?: unknown }).length
      if (e?.type !== 'LINK' || !safeLink(url)) return null
      if (!Number.isInteger(offset) || !Number.isInteger(length)) return null
      const start = offset as number
      const end = start + (length as number)
      if (start < 0 || end <= start || end > chars.length) return null
      return { end, url, span: chars.slice(start, end).join('') }
    })
    .filter((x): x is { end: number; url: string; span: string } => x !== null)
    .sort((a, b) => b.end - a.end)
  const out = chars
  for (const l of links) {
    const bare = l.url.replace(/^https?:\/\//, '').replace(/\/$/, '')
    if (l.span.includes(bare)) continue
    out.splice(l.end, 0, ` (${l.url})`)
  }
  return out.join('')
}

/**
 * An article as structured blocks (FxTwitter sends X's Draft.js content): headings, list items, paragraphs, the
 * author's Markdown (code and tables) and images in place. Anything else embedded is reported, never guessed at.
 */
function structuredArticle(
  article: Record<string, unknown>,
  content: { blocks: unknown[]; entityMap?: unknown },
  media: readonly ApiMedia[],
  reasons: Reason[],
): Block[] {
  const entities = entityMapOf(content.entityMap)
  // Only this article's own images (its cover and media_entities), matched by media id, never another post's media.
  const own = new Set(
    [article.cover_media, ...(Array.isArray(article.media_entities) ? article.media_entities : [])]
      .map(mediaKeyOf)
      .filter((k): k is string => Boolean(k)),
  )
  const byId = (id: unknown) =>
    typeof id === 'string' && /^\d{1,20}$/.test(id)
      ? media.find((m) => own.has(m.media_key) && m.media_key.endsWith(`_${id}`))
      : undefined
  const out: Block[] = []
  const cover = mediaKeyOf(article.cover_media)
  if (cover) {
    const m = media.find((x) => x.media_key === cover)
    const linked = m ? toMedia(m) : null
    if (linked) out.push({ type: 'media', media: linked })
    else reasons.push('media_not_included')
  }
  for (const raw of content.blocks) {
    const b = (raw ?? {}) as Draft
    const type = typeof b.type === 'string' ? b.type : 'unstyled'
    const text = normalizeNewlines(typeof b.text === 'string' ? b.text : '')
    if (type === 'atomic') {
      const range = Array.isArray(b.entityRanges) ? (b.entityRanges[0] as { key?: unknown } | undefined) : undefined
      const e = entities.get(String(range?.key))
      if (e?.type === 'DIVIDER') continue
      if (e?.type === 'MARKDOWN') {
        const md = (e.data as { markdown?: unknown } | undefined)?.markdown
        if (typeof md === 'string' && md.trim()) out.push({ type: 'markdown', text: normalizeNewlines(md) })
        continue
      }
      if (e?.type === 'MEDIA') {
        const items = (e.data as { mediaItems?: unknown } | undefined)?.mediaItems
        for (const it of Array.isArray(items) ? items : []) {
          const m = byId((it as { mediaId?: unknown }).mediaId)
          const linked = m ? toMedia(m) : null
          if (linked) out.push({ type: 'media', media: linked })
          else reasons.push('media_not_included')
        }
        continue
      }
      reasons.push('article_embed_not_included')
      continue
    }
    const linked = linkedText(text, b.entityRanges, entities).replace(/\s+$/u, '')
    if (!linked) continue
    if (/^header-/.test(type)) out.push({ type: 'heading', text: linked })
    else if (type === 'unordered-list-item' || type === 'ordered-list-item')
      out.push({ type: 'listItem', text: linked, ordered: type === 'ordered-list-item' })
    else out.push({ type: 'paragraph', text: linked })
  }
  if (out.some((b) => b.type === 'media')) reasons.push('media_linked')
  return out
}

function articleBlocks(
  post: ApiPost,
  media: readonly ApiMedia[],
  reasons: Reason[],
): { title: string | null; blocks: Block[]; media: Media[] } {
  const article = post.article ?? {}
  const titleObj = post.article_title ?? {}
  const title =
    typeof article.title === 'string' ? article.title : typeof titleObj.title === 'string' ? titleObj.title : null
  const content = article.content as { blocks?: unknown; entityMap?: unknown } | undefined
  if (content && Array.isArray(content.blocks) && content.blocks.length) {
    const blocks = structuredArticle(article, { blocks: content.blocks, entityMap: content.entityMap }, media, reasons)
    if (blocks.some((b) => b.type !== 'media')) return { title, blocks, media: [] }
  }
  const plain = typeof article.plain_text === 'string' ? article.plain_text : ''
  // The official API lists the cover and images by media key, without their place in the text.
  const keys = [
    mediaKeyOf(article.cover_media),
    ...(Array.isArray(article.media_entities) ? article.media_entities : []),
  ]
    .map(mediaKeyOf)
    .filter((k): k is string => Boolean(k))
  const linked = mediaFor(keys, media, reasons)
  if (plain.trim()) {
    reasons.push('article_structure_unavailable', 'article_text_unverified')
    return { title, blocks: [...paragraphs(plain), ...articleMarkdown(article)], media: linked }
  }
  reasons.push('article_body_missing')
  return { title, blocks: [], media: linked }
}

export function toItem(
  post: ApiPost,
  users: readonly ApiUser[],
  includedPosts: readonly ApiPost[],
  reasons: Reason[],
  media: readonly ApiMedia[] = [],
): Item {
  const author = authorOf(post, users)
  const article = isArticle(post) ? articleBlocks(post, media, reasons) : null
  const blocks = article ? article.blocks : paragraphs(postText(post, reasons))
  const ownMedia = [...(article?.media ?? []), ...mediaFor(post.attachments?.media_keys ?? [], media, reasons)]
  contentChecks(post, users, reasons)

  let quoted: QuotedPost | null = null
  const quoteRef = post.referenced_posts?.find((r) => r.type === 'quoted')
  if (quoteRef) {
    const q = includedPosts.find((p) => p.id === quoteRef.id)
    if (q) {
      const qAuthor = authorOf(q, users)
      contentChecks(q, users, reasons)
      // X sends a quoted article's body inside the quoted post (live check 2026-12-13), so it is read like any article.
      const qArticle = isArticle(q) ? articleBlocks(q, media, reasons) : null
      quoted = {
        id: q.id,
        url: postUrl(q.id, qAuthor.handle),
        author: qAuthor,
        article: qArticle ? { title: qArticle.title } : null,
        blocks: qArticle ? qArticle.blocks : paragraphs(postText(q, reasons)),
        media: [...(qArticle?.media ?? []), ...mediaFor(q.attachments?.media_keys ?? [], media, reasons)],
      }
    } else {
      reasons.push('quoted_post_unavailable')
    }
  }

  return {
    id: post.id,
    url: postUrl(post.id, author.handle),
    author,
    createdAt: post.created_at ?? null,
    missingParentId: null,
    article: article ? { title: article.title } : null,
    blocks,
    media: ownMedia,
    quoted,
  }
}

export function isArticle(post: ApiPost): boolean {
  return Boolean(post.article || post.article_title)
}

export function repliedTo(post: ApiPost): string | null {
  return post.referenced_posts?.find((r) => r.type === 'replied_to')?.id ?? null
}
