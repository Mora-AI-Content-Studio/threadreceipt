// The one list of statuses, reasons and hints. Everything else (render, CLI help, site copy) derives from it.

import { inWords, MAX_SEARCH_PAGES } from './limits.ts'

export const STATUSES = ['complete', 'partial', 'unknown', 'unavailable', 'user_supplied'] as const
export type Status = (typeof STATUSES)[number]

export const REASONS = [
  // Nothing in scope was retrieved.
  {
    code: 'not_found',
    status: 'unavailable',
    text: 'The post was not found. It may have been deleted, or the link may be wrong.',
  },
  {
    code: 'not_authorized',
    status: 'unavailable',
    text: 'The post is from a protected account or is otherwise not visible to this key.',
  },
  {
    code: 'resource_unavailable',
    status: 'unavailable',
    text: 'X reports the post as unavailable, for example withheld or from a suspended account.',
  },
  { code: 'rate_limited', status: 'unavailable', text: 'The X rate limit was reached. Try again later.' },
  {
    code: 'auth_failed',
    status: 'unavailable',
    text: 'The X API key was rejected or lacks access. Check X_BEARER_TOKEN.',
  },
  { code: 'quota_exhausted', status: 'unavailable', text: 'The X API credits for this key are used up.' },
  { code: 'upstream_error', status: 'unavailable', text: 'X returned an error, so nothing was retrieved.' },
  { code: 'not_in_recording', status: 'unavailable', text: 'The recording has no response for this post.' },
  {
    code: 'not_found_unconfirmed',
    status: 'unavailable',
    text: "FxTwitter didn't find the post. It may be deleted, protected or age-restricted; with an X API token, X itself is asked.",
  },
  {
    code: 'third_party_failed',
    status: 'unavailable',
    text: "FxTwitter, the free reader used without a token, couldn't read the post. Try again, or add an X API token to read it from X directly.",
  },
  {
    code: 'article_link_needs_post_url',
    status: 'unavailable',
    text: 'This is an article reader link with no post ID. Open the article on X, choose Share, then Copy link, and use that post link.',
  },
  // Pasted by the user.
  {
    code: 'user_supplied_text',
    status: 'user_supplied',
    text: 'This text was pasted by the user and was not checked against X.',
  },
  // Something in scope is known to be missing.
  {
    code: 'text_truncated',
    status: 'partial',
    text: 'The post text ends in a truncation mark and the full text was not returned.',
  },
  {
    code: 'quoted_post_unavailable',
    status: 'partial',
    text: 'The post quotes another post that could not be retrieved.',
  },
  { code: 'poll_not_included', status: 'partial', text: 'The post has a poll, which is not included.' },
  {
    code: 'media_not_included',
    status: 'partial',
    text: 'One or more images or videos are not included, because X sent no usable link for them.',
  },
  {
    code: 'media_linked',
    status: 'partial',
    text: 'Images and video are included as links and alt text, not described. Open them to see what they show.',
  },
  {
    code: 'article_embed_not_included',
    status: 'partial',
    text: 'The article embeds something other than an image or code (for example a post), which is not included.',
  },
  { code: 'author_missing', status: 'partial', text: 'X did not return who wrote this post.' },
  { code: 'text_missing', status: 'partial', text: 'X returned no text for this post.' },
  {
    code: 'repost_not_expanded',
    status: 'partial',
    text: 'This is a repost. Its text may be shortened; open the original post for the full text.',
  },
  { code: 'thread_gap', status: 'partial', text: "At least one post in the author's thread could not be retrieved." },
  {
    code: 'thread_truncated_by_limit',
    status: 'partial',
    text: `The thread is longer than the search limit (${inWords(MAX_SEARCH_PAGES)} pages), so some of its posts were not retrieved (search returns the newest first, so most likely the earliest replies).`,
  },
  {
    code: 'article_structure_unavailable',
    status: 'partial',
    text: "The article came back as plain text: headings, lists and embeds are not shown, and the author's code blocks and tables are placed after the text rather than where they appear.",
  },
  { code: 'article_body_missing', status: 'partial', text: 'The post has an article, but its body was not returned.' },
  // Completeness can't be determined.
  {
    code: 'thread_start_unknown',
    status: 'unknown',
    text: "The author's reply data doesn't say where this thread starts (a reply with no reference, or replies that point at each other in a loop), so posts before it may be missing.",
  },
  {
    code: 'thread_conversation_unknown',
    status: 'unknown',
    text: "X didn't return the post's author or conversation, so other posts in the author's thread could not be checked.",
  },
  {
    code: 'thread_continuation_unverified',
    status: 'unknown',
    text: "Thread search failed, so other posts in the author's thread could not be checked.",
  },
  {
    code: 'thread_tail_unverified',
    status: 'unknown',
    text: "Posts after the linked one come from X search, which can miss posts, and the author's numbering (for example 5/5) does not confirm that the last one was retrieved.",
  },
  {
    code: 'thread_replies_unverified',
    status: 'unknown',
    text: "The author's numbering matches the posts found, but X search can miss other replies the author added to the thread, so it can't be confirmed whole.",
  },
  {
    code: 'thread_post_unplaced',
    status: 'unknown',
    text: "The author has a post in this conversation whose place in the thread can't be proven (it replies to a post that wasn't returned, its reply reference is missing, or it starts a separate chain in this conversation), so it may belong to this thread.",
  },
  {
    code: 'thread_branched',
    status: 'unknown',
    text: 'The author replied to their own thread more than once at the same point, so the thread has branches.',
  },
  {
    code: 'article_text_unverified',
    status: 'unknown',
    text: 'There is no check yet that the article text is the full body rather than a preview.',
  },
  {
    code: 'third_party_unverified',
    status: 'unknown',
    text: 'Read through FxTwitter, a free open-source reader of X, not from X itself, so it is not confirmed whole.',
  },
  {
    code: 'thread_needs_x_token',
    status: 'unknown',
    text: "Only the linked post was read. FxTwitter didn't return the thread; reading it through the official X API needs an X API token.",
  },
  {
    code: 'thread_unrolled_by_third_party',
    status: 'unknown',
    text: "The thread was put together by FxTwitter from X's conversation view. It follows one branch and can stop early or leave posts out without saying so, so posts may be missing.",
  },
  {
    code: 'import_unverified',
    status: 'unknown',
    text: 'This came from an imported file, not a live request to X, so it cannot be confirmed as whole.',
  },
] as const satisfies readonly { code: string; status: Status; text: string }[]

export type Reason = (typeof REASONS)[number]['code']

/** Facts worth telling the reader that don't change the status. */
export const HINTS = [
  { code: 'in_thread', text: 'This post is part of a thread. Ask for the thread to get the other posts.' },
  { code: 'edited', text: 'This post was edited. The latest version is shown.' },
  { code: 'repost_original_shown', text: 'The link is a repost. The original post is shown, with its own author.' },
  {
    code: 'edits_not_checked',
    text: 'FxTwitter does not report edit history, so an edited post shows its latest version without saying so.',
  },
  {
    code: 'handle_mismatch',
    text: 'The link named a different account than the one that wrote the post. The source URL uses the real author.',
  },
] as const

export type Hint = (typeof HINTS)[number]['code']

const byCode = new Map<string, (typeof REASONS)[number]>(REASONS.map((r) => [r.code, r]))
const hintsByCode = new Map<string, (typeof HINTS)[number]>(HINTS.map((h) => [h.code, h]))

export function reasonText(code: Reason): string {
  return byCode.get(code)?.text ?? code
}

export function hintText(code: Hint): string {
  return hintsByCode.get(code)?.text ?? code
}

// Precedence: unavailable > user_supplied > partial > unknown > complete.
const RANK: Record<Status, number> = { unavailable: 4, user_supplied: 3, partial: 2, unknown: 1, complete: 0 }

export function statusFor(reasons: readonly Reason[]): Status {
  let status: Status = 'complete'
  for (const code of reasons) {
    const s = byCode.get(code)?.status ?? 'unknown'
    if (RANK[s] > RANK[status]) status = s
  }
  return status
}
