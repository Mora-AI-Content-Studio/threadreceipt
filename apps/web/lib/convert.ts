// The web transport. Holds no conversion logic: it picks a source and calls the core, exactly as the CLI does.
// Synthetic samples always convert from their recordings. Other post links go through the live provider the server
// action passes in (lib/live.ts: kill switch, rate limit, then FxTwitter first and X, metered, as the fallback);
// without it they return `live-off`. Kept free of Next imports so the parity test can call it directly.
import { type IngestResult, InputError, ingest, parseXUrl, recordedSource, render } from 'threadreceipt'
import manifest from '../../../fixtures/manifest.json'
import a01 from '../../../fixtures/recordings/A01.json'
import a05 from '../../../fixtures/recordings/A05.json'
import e01 from '../../../fixtures/recordings/E01.json'
import i01 from '../../../fixtures/recordings/I01.json'
import p02 from '../../../fixtures/recordings/P02.json'
import p05 from '../../../fixtures/recordings/P05.json'
import t31 from '../../../fixtures/recordings/T31.json'
import type { LiveGate } from './live'

export type Sample = { id: string; label: string; url: string; thread: boolean; recording: unknown }

/**
 * A sample's link and scope come from its case in fixtures/manifest.json, so they can't drift from the case the
 * eval and the parity test check. Only the label is the site's own. A missing case fails at startup and in the tests.
 */
function sample(id: string, label: string, recording: unknown): Sample {
  const c = (manifest.cases as { id: string; url: string; scope?: string }[]).find((x) => x.id === id)
  if (!c) throw new Error(`Sample ${id} is not a case in fixtures/manifest.json`)
  return { id, label, url: c.url, thread: c.scope === 'thread', recording }
}

/** One synthetic sample per status the tool reports. Ids are unique, so a pasted sample link finds its recording. */
export const SAMPLES: Sample[] = [
  // The first sample is the page's "Try an example": a post that quotes an X Article, the case people paste most.
  sample('A05', 'Post quoting an article', a05),
  sample('P05', 'Post with a quote', p05),
  sample('P02', 'Long post', p02),
  sample('T31', 'Thread with a gap', t31),
  sample('I01', 'Thread search failed', i01),
  sample('A01', 'Article', a01),
  sample('E01', 'Deleted post', e01),
]

export const MAX_URL_LENGTH = 2048

export type ConvertState =
  | { kind: 'idle' }
  | { kind: 'input-error'; url: string; message: string }
  | { kind: 'live-off'; url: string; id: string }
  | { kind: 'budget-used'; url: string }
  | { kind: 'rate-limited'; url: string }
  | {
      kind: 'result'
      url: string
      sample: string | null
      live: boolean
      /** Whether "Read the thread" can return more: always for a live link, for a sample only when it has a thread. */
      threadable: boolean
      result: IngestResult
      markdown: string
      json: string
    }
  | { kind: 'error'; url: string }

/** How a non-sample link reaches X. Provided by the server action (lib/live.ts); absent means live is off. */
export type LiveProvider = () => LiveGate

export async function convertUrl(
  rawUrl: string,
  thread: boolean,
  now?: string,
  live?: LiveProvider,
): Promise<ConvertState> {
  const url = rawUrl.trim()
  if (!url)
    return { kind: 'input-error', url: '', message: 'Paste an X post link, like https://x.com/name/status/123.' }
  if (url.length > MAX_URL_LENGTH) return { kind: 'input-error', url: '', message: 'That link is too long.' }
  try {
    const identity = parseXUrl(url)
    const scope = thread ? 'thread' : 'post'
    const options = now ? ({ scope, now } as const) : ({ scope } as const)
    let sample: Sample | undefined
    let result: IngestResult
    if (identity.kind === 'article-link') {
      result = await ingest({ url }, options)
    } else {
      // A sample matches only under its own account (or the handle-less /i/web/ form), so a sample can never be
      // presented as another account's post.
      sample = SAMPLES.find((s) => {
        const own = parseXUrl(s.url)
        // Handles are case-insensitive on X, so Ada_Example still finds the sample (and never costs a live call).
        return (
          own.id === identity.id &&
          (identity.handle === null || identity.handle.toLowerCase() === own.handle?.toLowerCase())
        )
      })
      if (sample) {
        const source = recordedSource(sample.recording, { trust: 'fixture', label: 'synthetic-sample' })
        result = await ingest({ url }, { ...options, source })
      } else {
        const gate = live ? live() : ({ ok: false, reason: 'off' } as const)
        if (!gate.ok) {
          if (gate.reason === 'budget') return { kind: 'budget-used', url }
          if (gate.reason === 'rate') return { kind: 'rate-limited', url }
          return { kind: 'live-off', url, id: identity.id }
        }
        result = await ingest(
          { url },
          { ...options, source: gate.source, ...(gate.fallback ? { fallback: gate.fallback } : {}) },
        )
        // A refused call answered ingest with a stand-in, so show why it was refused, not the result. The spend store
        // being unreachable is an error (nothing reached X unmetered). When the budget ran out part-way, read again
        // through FxTwitter alone: free reads never wait on the budget (ADR 0011 point 7).
        const refused = gate.refusal()
        if (refused === 'store-down') return { kind: 'error', url }
        if (refused === 'budget') result = await ingest({ url }, { ...options, source: gate.source })
        // Only X could settle a post FxTwitter couldn't read or confirm, and the budget can't pay for it.
        const needsX = result.reasons.some((r) => r === 'third_party_failed' || r === 'not_found_unconfirmed')
        if ((refused === 'budget' || gate.budgetSpent) && needsX) return { kind: 'budget-used', url }
      }
    }
    return {
      kind: 'result',
      url,
      sample: sample?.id ?? null,
      live: !sample && identity.kind === 'post',
      threadable: sample ? sample.thread : identity.kind === 'post',
      result,
      markdown: render(result, 'markdown'),
      json: render(result, 'json'),
    }
  } catch (err) {
    if (err instanceof InputError) return { kind: 'input-error', url, message: err.message }
    return { kind: 'error', url }
  }
}
