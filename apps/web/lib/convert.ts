// The web transport. Holds no conversion logic: it picks a source and calls the core, exactly as the CLI does.
// This build has no live X access (ADR 0004), so only synthetic samples convert; any other post link returns
// `live-off`. Kept free of Next imports so the parity test can call it directly.
import { type IngestResult, InputError, ingest, parseXUrl, recordedSource, render } from 'social-ingest'
import a01 from '../../../fixtures/recordings/A01.json'
import e01 from '../../../fixtures/recordings/E01.json'
import i01 from '../../../fixtures/recordings/I01.json'
import p02 from '../../../fixtures/recordings/P02.json'
import p05 from '../../../fixtures/recordings/P05.json'
import t03 from '../../../fixtures/recordings/T03.json'

export type Sample = { id: string; label: string; url: string; thread: boolean; recording: unknown }

/** One synthetic sample per status the tool reports. Ids are unique, so a pasted sample link finds its recording. */
export const SAMPLES: Sample[] = [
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
    id: 'T03',
    label: 'Thread with a gap',
    url: 'https://x.com/ada_example/status/2060000000000000010',
    thread: true,
    recording: t03,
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
  | { kind: 'result'; url: string; sample: string | null; result: IngestResult; markdown: string; json: string }
  | { kind: 'error'; url: string }

export async function convertUrl(rawUrl: string, thread: boolean, now?: string): Promise<ConvertState> {
  const url = rawUrl.trim()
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
        return own.id === identity.id && (identity.handle === null || identity.handle === own.handle)
      })
      if (!sample) return { kind: 'live-off', url, id: identity.id }
      const source = recordedSource(sample.recording, { trust: 'fixture', label: 'synthetic-sample' })
      result = await ingest({ url }, { ...options, source })
    }
    return {
      kind: 'result',
      url,
      sample: sample?.id ?? null,
      result,
      markdown: render(result, 'markdown'),
      json: render(result, 'json'),
    }
  } catch (err) {
    if (err instanceof InputError) return { kind: 'input-error', url, message: err.message }
    return { kind: 'error', url }
  }
}
