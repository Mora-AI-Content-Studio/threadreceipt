// The web transport. Holds no conversion logic: it picks a source and calls the core, exactly as the CLI does.
// Synthetic samples always convert from their recordings. Other post links go to X only through the live provider
// the server action passes in (lib/live.ts: key, budget, rate limit, kill switch); without it they return
// `live-off`. Kept free of Next imports so the parity test can call it directly.
import { type IngestResult, InputError, ingest, parseXUrl, recordedSource, render, type XSource } from 'threadreceipt'
import a01 from '../../../fixtures/recordings/A01.json'
import a05 from '../../../fixtures/recordings/A05.json'
import e01 from '../../../fixtures/recordings/E01.json'
import i01 from '../../../fixtures/recordings/I01.json'
import p02 from '../../../fixtures/recordings/P02.json'
import p05 from '../../../fixtures/recordings/P05.json'
import t31 from '../../../fixtures/recordings/T31.json'

export type Sample = { id: string; label: string; url: string; thread: boolean; recording: unknown }

/** One synthetic sample per status the tool reports. Ids are unique, so a pasted sample link finds its recording. */
export const SAMPLES: Sample[] = [
  // The first sample is the page's "Try an example": a post that quotes an X Article, the case people paste most.
  {
    id: 'A05',
    label: 'Post quoting an article',
    url: 'https://x.com/ada_example/status/2060000000000000053',
    thread: false,
    recording: a05,
  },
  {
    id: 'P05',
    label: 'Post with a quote',
    url: 'https://x.com/ada_example/status/2060000000000000005',
    thread: false,
    recording: p05,
  },
  {
    id: 'P02',
    label: 'Long post',
    url: 'https://x.com/ada_example/status/2060000000000000002',
    thread: false,
    recording: p02,
  },
  {
    id: 'T31',
    label: 'Thread with a gap',
    url: 'https://x.com/ada_example/status/2060000000000000015',
    thread: true,
    recording: t31,
  },
  {
    id: 'I01',
    label: 'Thread search failed',
    url: 'https://x.com/ada_example/status/2060000000000000070',
    thread: true,
    recording: i01,
  },
  {
    id: 'A01',
    label: 'Article',
    url: 'https://x.com/ada_example/status/2060000000000000080',
    thread: false,
    recording: a01,
  },
  {
    id: 'E01',
    label: 'Deleted post',
    url: 'https://x.com/ada_example/status/2060000000000000090',
    thread: false,
    recording: e01,
  },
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
      result: IngestResult
      markdown: string
      json: string
    }
  | { kind: 'error'; url: string }

/** How a non-sample link reaches X. Provided by the server action (lib/live.ts); absent means live is off. */
export type LiveProvider = () =>
  | { ok: true; source: XSource; budgetHit?: () => boolean; storeDown?: () => boolean }
  | { ok: false; reason: 'off' | 'budget' | 'rate' }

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
        result = await ingest({ url }, { ...options, source: gate.source })
        // The spend store couldn't be reached: nothing was sent to X unmetered, and it isn't the budget running out.
        if (gate.storeDown?.()) return { kind: 'error', url }
        // The budget ran out part-way: say so, rather than let a refused call read as X's rate limit.
        if (gate.budgetHit?.()) return { kind: 'budget-used', url }
      }
    }
    return {
      kind: 'result',
      url,
      sample: sample?.id ?? null,
      live: !sample && identity.kind === 'post',
      result,
      markdown: render(result, 'markdown'),
      json: render(result, 'json'),
    }
  } catch (err) {
    if (err instanceof InputError) return { kind: 'input-error', url, message: err.message }
    return { kind: 'error', url }
  }
}
