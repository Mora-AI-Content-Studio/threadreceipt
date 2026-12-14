import type { IngestResult, Status } from 'threadreceipt'

type Tone = 'success' | 'warning' | 'danger' | 'neutral'
type AlertTone = 'info' | 'warning' | 'danger'

/** How each status looks on the page (docs/design/page-plan.md). Status colours mean status only. */
/** `description` is the longer explanation the page's status list and the Markdown version both show. */
export const STATUS_VIEW: Record<
  Status,
  { label: string; badge: Tone; alert: AlertTone | null; title: string; description: string }
> = {
  complete: {
    label: 'Complete',
    badge: 'success',
    alert: null,
    title: 'Everything in scope was retrieved',
    description:
      'The post came back whole from X itself. Only single posts read through the official X API can be complete.',
  },
  partial: {
    label: 'Partial',
    badge: 'warning',
    alert: 'warning',
    title: 'Some of the source is missing',
    description: 'Some posts are missing. The result lists which, and why.',
  },
  unknown: {
    label: 'Not verified',
    badge: 'neutral',
    alert: 'info',
    title: 'This may not be the whole source',
    description:
      'It may be whole but cannot be checked: it was read through FxTwitter rather than X, or it is a thread, and X search can miss replies.',
  },
  unavailable: {
    label: 'Unavailable',
    badge: 'danger',
    alert: 'danger',
    title: 'Nothing could be retrieved',
    description: 'Nothing came back. The result says why: deleted, protected or rate limited.',
  },
  user_supplied: {
    label: 'Pasted text',
    badge: 'neutral',
    alert: 'info',
    title: 'Pasted text, not checked against X',
    description: 'Text you supplied, not checked against X.',
  },
}

const KIND: Record<IngestResult['kind'], string> = { post: 'Post', thread: 'Thread', article: 'Article', text: 'Text' }

export function summary(r: IngestResult): string {
  const author = r.items[0]?.author
  const who = author ? `${author.name ?? ''}${author.handle ? ` @${author.handle}` : ''}`.trim() : null
  const count = r.items.length === 1 ? '1 post' : `${r.items.length} posts`
  // A count only says something for threads; with nothing retrieved, name the post instead of a bare "Post".
  if (!r.items.length) return [KIND[r.kind], r.source.id].filter(Boolean).join(' ')
  return [KIND[r.kind], who, r.kind === 'thread' ? count : null].filter(Boolean).join(' · ')
}

export function fileBase(r: IngestResult): string {
  return r.source.id ? `x-${r.source.id}` : 'x-source'
}
