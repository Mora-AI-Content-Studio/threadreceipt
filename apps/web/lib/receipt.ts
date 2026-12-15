import { type IngestResult, REASONS } from 'threadreceipt'
import { STATUS_VIEW } from './status'

/**
 * The receipt on the result: what the agent gets, then what is missing. `ok` is something we have; `limit` is something
 * threadreceipt never includes or cannot check (expected, the agent should know); `lost` is source that should be
 * there and isn't. The words come from the core's reasons; this only orders them and names each one briefly.
 */
export type Level = 'ok' | 'limit' | 'lost'
export type Row = { key: string; level: Level; title: string; detail: string }

const LIMITS = new Set([
  'media_linked',
  'poll_not_included',
  'repost_not_expanded',
  'article_structure_unavailable',
  'article_text_unverified',
  'import_unverified',
])

const SHORT: Record<string, string> = {
  media_not_included: 'Some images or video missing',
  media_linked: 'Images and video as links, not described',
  article_embed_not_included: 'An embedded post in the article not included',
  third_party_unverified: 'Read through FxTwitter, not X',
  not_found_unconfirmed: 'FxTwitter could not find the post',
  third_party_failed: 'FxTwitter did not answer',
  thread_needs_x_token: 'Thread not returned; only the linked post',
  poll_not_included: 'Poll not included',
  repost_not_expanded: 'Repost not expanded',
  article_structure_unavailable: 'Article layout as plain text',
  article_text_unverified: 'Article length not checked',
  article_body_missing: 'Article text missing',
  author_missing: 'Author missing',
  quoted_post_unavailable: 'Quoted post missing',
  text_truncated: 'Text cut short',
  text_missing: 'Text missing',
  thread_gap: 'A post is missing from the thread',
  thread_truncated_by_limit: 'Thread is longer than the limit',
  thread_start_unknown: 'Start of the thread not found',
  thread_conversation_unknown: 'Thread could not be checked',
  thread_continuation_unverified: 'Thread may continue',
  thread_tail_unverified: 'Thread may continue',
  thread_replies_unverified: 'Thread may have more replies',
  thread_post_unplaced: 'A reply could not be placed',
  thread_branched: 'Thread branches',
  thread_unrolled_by_third_party: 'Thread put together by FxTwitter',
  import_unverified: 'Imported file, not checked against X',
}

const handle = (h: string | null) => (h ? `@${h}` : 'an unknown author')

export function receipt(r: IngestResult, reasonText: Record<string, string>): Row[] {
  const rows: Row[] = []
  const has = (code: string) => (r.reasons as readonly string[]).includes(code)
  const first = r.items[0]
  if (first) {
    if (!has('text_truncated') && !has('text_missing')) {
      rows.push(
        r.items.length > 1
          ? { key: 'text', level: 'ok', title: `${r.items.length} posts, in thread order`, detail: 'Word for word.' }
          : {
              key: 'text',
              level: 'ok',
              title: first.article ? 'Article text' : 'Post text, word for word',
              detail: first.article?.title ? `"${first.article.title}"` : 'Links expanded to their full address.',
            },
      )
    }
    const media = r.items.flatMap((item) => [
      ...item.blocks.filter((b) => b.type === 'media'),
      ...item.media,
      ...(item.quoted?.media ?? []),
      ...(item.quoted?.blocks.filter((b) => b.type === 'media') ?? []),
    ]).length
    // When the images came back as links (media_linked), the count and that limit are one row about the same images:
    // a tick for "9 images" beside a note that they are links read as two verdicts on one thing.
    const count = media === 1 ? 'One image or video' : `${media} images or videos`
    if (media && has('media_linked')) {
      rows.push({
        key: 'media_linked',
        level: 'limit',
        title: `${count}, as links`,
        detail: reasonText.media_linked ?? '',
      })
    } else if (media) {
      rows.push({
        key: 'media',
        level: 'ok',
        title: count,
        detail: "Linked from X's own media hosts, with the author's alt text where there is any.",
      })
    }
    for (const item of r.items) {
      const q = item.quoted
      if (!q) continue
      if (q.author.handle) {
        rows.push({
          key: `q-${q.id}`,
          level: 'ok',
          title: 'Quoted post and its author',
          detail: handle(q.author.handle),
        })
      }
      if (q.article && q.blocks.length) {
        rows.push({
          key: `qa-${q.id}`,
          level: 'ok',
          title: 'Quoted article text',
          detail: q.article.title ? `"${q.article.title}"` : 'Untitled article',
        })
      }
    }
  }
  for (const code of r.reasons) {
    if (code === 'media_linked' && rows.some((x) => x.key === code)) continue
    // Unknown-status reasons mean "not checked", not lost: the source may be whole.
    const unchecked = REASONS.find((x) => x.code === code)?.status === 'unknown'
    const level: Level = LIMITS.has(code) || unchecked ? 'limit' : 'lost'
    rows.push({ key: code, level, title: SHORT[code] ?? reasonText[code] ?? code, detail: reasonText[code] ?? '' })
  }
  return rows
}

/**
 * The status badge: the status label only ("Partial", "Not verified"), with the tone of the most serious row. The rows
 * right under it say why, so the badge doesn't repeat one of them.
 */
export function pill(r: IngestResult, rows: Row[]): { tone: 'success' | 'warning' | 'neutral'; text: string } {
  const label = STATUS_VIEW[r.status].label
  if (rows.some((x) => x.level === 'lost')) return { tone: 'warning', text: label }
  return { tone: r.status === 'complete' ? 'success' : 'neutral', text: label }
}
