// Turns validated API posts into items. Owns: which text is the post's text, link expansion, quotes and articles.
import type { ApiPost, ApiUser } from './api.ts'
import { postUrl } from './identity.ts'
import type { Reason } from './reasons.ts'
import type { Author, Block, Item, QuotedPost } from './types.ts'

const TRUNCATION_MARK = /…$/u
// Posts over 280 characters come back truncated in `text`, with the full text in `note_post`.
const TRUNCATED_MIN_LENGTH = 275

export function authorOf(post: ApiPost, users: readonly ApiUser[]): Author {
  const user = users.find((u) => u.id === post.author_id)
  // Names are free text: collapse to one line so they can't start a new Markdown block. Handles must be real handles.
  const name = user?.name?.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim() || null
  const handle = user?.username && /^[A-Za-z0-9_]{1,15}$/.test(user.username) ? user.username : null
  return { id: post.author_id ?? '', name, handle }
}

/** Replace t.co links with their expanded URL. Entity offsets count Unicode code points. */
function expandLinks(
  text: string,
  urls: readonly { start: number; end: number; url?: string | undefined; expanded_url?: string | null | undefined }[],
): string {
  const chars = Array.from(text)
  const sorted = [...urls].sort((a, b) => b.start - a.start)
  for (const u of sorted) {
    if (!u.expanded_url || u.start < 0 || u.end > chars.length || u.start >= u.end) continue
    const original = chars.slice(u.start, u.end).join('')
    // Only replace when the range really holds the short link, so a bad offset can't corrupt the text.
    if (u.url && original !== u.url) continue
    chars.splice(u.start, u.end - u.start, ...Array.from(u.expanded_url))
  }
  return chars.join('')
}

export function paragraphs(text: string): Block[] {
  return text
    .split(/\n{2,}/)
    .map((t) => t.replace(/\s+$/u, ''))
    .filter((t) => t.length > 0)
    .map((t) => ({ type: 'paragraph' as const, text: t }))
}

function postText(post: ApiPost, reasons: Reason[]): string {
  if (post.note_post?.text) return expandLinks(post.note_post.text, post.note_post.entities?.urls ?? [])
  if (TRUNCATION_MARK.test(post.text) && Array.from(post.text).length >= TRUNCATED_MIN_LENGTH)
    reasons.push('text_truncated')
  return expandLinks(post.text, post.entities?.urls ?? [])
}

function articleBlocks(post: ApiPost, reasons: Reason[]): { title: string | null; blocks: Block[] } {
  const article = post.article ?? {}
  const title = typeof article.title === 'string' ? article.title : null
  const plain = typeof article.plain_text === 'string' ? article.plain_text : ''
  if (plain.trim()) {
    reasons.push('article_structure_unavailable', 'article_text_unverified')
    return { title, blocks: paragraphs(plain) }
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
  const isArticle = Boolean(post.article)
  const article = isArticle ? articleBlocks(post, reasons) : null
  const blocks = article ? article.blocks : paragraphs(postText(post, reasons))
  if (post.attachments?.poll_ids?.length) reasons.push('poll_not_included')

  let quoted: QuotedPost | null = null
  const quoteRef = post.referenced_posts?.find((r) => r.type === 'quoted')
  if (quoteRef) {
    const q = includedPosts.find((p) => p.id === quoteRef.id)
    if (q) {
      const qAuthor = authorOf(q, users)
      quoted = {
        id: q.id,
        url: postUrl(q.id, qAuthor.handle),
        author: qAuthor,
        blocks: paragraphs(postText(q, reasons)),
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

export function repliedTo(post: ApiPost): string | null {
  return post.referenced_posts?.find((r) => r.type === 'replied_to')?.id ?? null
}
