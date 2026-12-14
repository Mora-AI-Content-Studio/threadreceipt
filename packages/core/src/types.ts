import type { Hint, Reason, Status } from './reasons.ts'

export type Scope = 'post' | 'thread'

/**
 * Source text. `markdown` is a block the author wrote in Markdown inside an article (a fenced code block or a table),
 * kept verbatim from X's article.entities.code[].content.
 */
export type Block = { type: 'paragraph'; text: string } | { type: 'markdown'; text: string }

export type Author = { id: string; name: string | null; handle: string | null }

/** `article` is set when the quoted post is an X Article; its body is in `blocks`. */
export type QuotedPost = {
  id: string
  url: string
  author: Author
  article: { title: string | null } | null
  blocks: Block[]
}

export type Item = {
  id: string
  url: string
  author: Author
  createdAt: string | null
  /** A post in the thread was not retrieved and belongs directly before this one. */
  missingParentId: string | null
  article: { title: string | null } | null
  blocks: Block[]
  quoted: QuotedPost | null
}

export type IngestResult = {
  schemaVersion: 1
  source: { platform: 'x'; requestedUrl: string | null; canonicalUrl: string | null; id: string | null }
  kind: 'post' | 'thread' | 'article' | 'text'
  scope: Scope
  status: Status
  reasons: Reason[]
  hints: Hint[]
  items: Item[]
  /** Text the user pasted. Never mixed with posts retrieved from X. */
  suppliedText: Block[] | null
  provenance: { retrievedFrom: string; fetchedAt: string; requests: number }
}

/** A raw HTTP response from the official X API, or a recorded one. */
export type RawResponse = { status: number; body: unknown }

/**
 * Where raw official-API responses come from. Two adapters: `xApiSource` (live) and `recordedSource` (a saved
 * recording, used for imports and fixtures). Normalisation never happens here; the core owns it.
 */
export type XSource = {
  label: string
  /** live: a request to X now. fixture: a recorded response standing in for live (tests). import: a user's file. */
  trust: 'live' | 'fixture' | 'import'
  lookup(id: string): Promise<RawResponse>
  /** One page of the author's posts in a conversation; pass the previous page's `next_token` for the next page. */
  conversation(rootId: string, handle: string, pageToken?: string): Promise<RawResponse>
}

export type IngestInput = { url: string } | { text: string; url?: string }

export type IngestOptions = {
  source?: XSource | undefined
  scope?: Scope
  /** ISO timestamp; defaults to the current time. Tests pass a fixed value. */
  now?: string
}
