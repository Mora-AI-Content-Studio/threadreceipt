// Turns validated API posts into items. Owns: which text is the post's text, link expansion, quotes and articles.
import type { ApiPost, ApiUser } from './api.ts'
import { postUrl } from './identity.ts'
import type { Reason } from './reasons.ts'
import type { Author, Block, Item, QuotedPost } from './types.ts'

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
  if (post.attachments?.media_keys?.length) reasons.push('media_not_included')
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

function articleBlocks(post: ApiPost, reasons: Reason[]): { title: string | null; blocks: Block[] } {
  const article = post.article ?? {}
  const titleObj = post.article_title ?? {}
  const title =
    typeof article.title === 'string' ? article.title : typeof titleObj.title === 'string' ? titleObj.title : null
  const plain = typeof article.plain_text === 'string' ? article.plain_text : ''
  const listed = (v: unknown) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' && v.length > 0)
  if (listed(article.cover_media) || listed(article.media_entities)) reasons.push('media_not_included')
  if (plain.trim()) {
    reasons.push('article_structure_unavailable', 'article_text_unverified')
    return { title, blocks: [...paragraphs(plain), ...articleMarkdown(article)] }
  }
  reasons.push('article_body_missing')
  return { title, blocks: [] }
}

export function toItem(
  post: ApiPost,
  users: readonly ApiUser[],
  includedPosts: readonly ApiPost[],
  reasons: Reason[],
): Item {
  const author = authorOf(post, users)
  const article = isArticle(post) ? articleBlocks(post, reasons) : null
  const blocks = article ? article.blocks : paragraphs(postText(post, reasons))
  contentChecks(post, users, reasons)

  let quoted: QuotedPost | null = null
  const quoteRef = post.referenced_posts?.find((r) => r.type === 'quoted')
  if (quoteRef) {
    const q = includedPosts.find((p) => p.id === quoteRef.id)
    if (q) {
      const qAuthor = authorOf(q, users)
      contentChecks(q, users, reasons)
      // X sends a quoted article's body inside the quoted post (live check 2026-12-13), so it is read like any article.
      const qArticle = isArticle(q) ? articleBlocks(q, reasons) : null
      quoted = {
        id: q.id,
        url: postUrl(q.id, qAuthor.handle),
        author: qAuthor,
        article: qArticle ? { title: qArticle.title } : null,
        blocks: qArticle ? qArticle.blocks : paragraphs(postText(q, reasons)),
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
    quoted,
  }
}

export function isArticle(post: ApiPost): boolean {
  return Boolean(post.article || post.article_title)
}

export function repliedTo(post: ApiPost): string | null {
  return post.referenced_posts?.find((r) => r.type === 'replied_to')?.id ?? null
}
