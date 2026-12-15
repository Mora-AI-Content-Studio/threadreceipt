// Every recording through the live adapter: xApiSource asking a stand-in that answers from the recording gives the
// same result as replaying the recording directly. This checks the requests xApiSource sends and how it reads the
// answers, across every fixture, threads and error cases included, with no network.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { answer, standInFetch } from '../../../fixtures/x-standin.ts'
import { fxTwitterSource, ingest, type Recording, recordedSource, xApiSource } from '../src/index.ts'
import { fixturesDir, loadRecording, manifest, NOW } from './helpers.ts'

const isFx = (rec: Recording) => Object.values(rec.lookups).some((r) => r.shape === 'fxtwitter')

/**
 * A stand-in for api.fxtwitter.com that answers /2/status/{id} from the recording's lookups and /2/thread/{id} from its
 * conversation, only for the id that thread is about (so a thread asked for by the wrong id is a 404), and records
 * every header sent.
 */
function fxStandIn(rec: Recording) {
  const seen: Headers[] = []
  const notFound = { status: 404, body: { code: 404, message: 'NOT_FOUND' } }
  const fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    seen.push(new Headers(init?.headers))
    const path = new URL(String(input)).pathname
    const statusId = path.match(/^\/2\/status\/(\d+)$/)?.[1]
    const threadId = path.match(/^\/2\/thread\/(\d+)$/)?.[1]
    const conv = Array.isArray(rec.conversation) ? undefined : rec.conversation
    const about = (conv?.body as { status?: { id?: string } } | null)?.status?.id
    const r = statusId
      ? (rec.lookups[statusId] ?? notFound)
      : threadId && conv?.shape === 'fxtwitter' && about === threadId
        ? conv
        : notFound
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } })
  }) as typeof globalThis.fetch
  return { fetch, seen }
}

const compared: string[] = []
const live = manifest.cases.filter((c) => c.recording && (c.trust ?? 'fixture') === 'fixture' && c.text === undefined)

describe('stand-in X API', () => {
  it('answers lookups, first search pages and follow-up pages from the recording', () => {
    const t05 = manifest.cases.find((c) => c.id === 'T05')
    if (!t05) throw new Error('T05 missing from the manifest')
    const rec = loadRecording(t05) as Recording
    expect(answer(rec, '/2/tweets/2060000000000000010').status).toBe(200)
    expect(answer(rec, '/2/tweets/9').status).toBe(503)
    const first = answer(rec, '/2/tweets/search/all?query=x') as { body: { meta: { next_token: string } } }
    const second = answer(rec, `/2/tweets/search/all?next_token=${first.body.meta.next_token}`)
    expect(second).not.toEqual(first)
    expect(answer(rec, '/2/tweets/search/all?next_token=nope').status).toBe(503)
  })

  for (const c of live) {
    it(`${c.id}: the live adapter gives the same result as the recording`, async () => {
      const rec = loadRecording(c) as Recording
      const scope = c.scope ?? 'post'
      const back = c.fallback
        ? (JSON.parse(readFileSync(join(fixturesDir, c.fallback), 'utf8')) as Recording)
        : undefined
      const replay = await ingest(
        { url: c.url },
        {
          source: recordedSource(rec, { trust: 'fixture' }),
          scope,
          now: NOW,
          ...(back ? { fallback: recordedSource(back, { trust: 'fixture' }) } : {}),
        },
      )
      let viaLive: Awaited<ReturnType<typeof ingest>>
      if (isFx(rec)) {
        const fx = fxStandIn(rec)
        const fallback = back ? xApiSource('stand-in', { fetch: standInFetch(back).fetch }) : undefined
        viaLive = await ingest(
          { url: c.url },
          {
            source: fxTwitterSource({ baseUrl: 'http://127.0.0.1:9', fetch: fx.fetch }),
            scope,
            now: NOW,
            ...(fallback ? { fallback } : {}),
          },
        )
        // Token isolation: the X token never travels to FxTwitter, whatever the case.
        expect(fx.seen.length).toBeGreaterThan(0)
        for (const h of fx.seen) expect(h.has('authorization')).toBe(false)
      } else {
        const { fetch } = standInFetch(rec)
        viaLive = await ingest({ url: c.url }, { source: xApiSource('stand-in', { fetch }), scope, now: NOW })
      }
      // A request the recording doesn't hold is status 0 on replay and an outage (503) over HTTP, so those differ.
      if (replay.reasons.includes('not_in_recording')) return
      expect(viaLive.status).toBe(replay.status)
      expect(viaLive.reasons).toEqual(replay.reasons)
      expect(viaLive.hints).toEqual(replay.hints)
      expect(viaLive.items).toEqual(replay.items)
      expect(viaLive.provenance.requests).toBe(replay.provenance.requests)
      compared.push(c.id)
    })
  }

  it('compares almost every fixture, threads included', () => {
    expect(compared.length).toBeGreaterThanOrEqual(live.length - 5)
    expect(compared.filter((id) => id.startsWith('T')).length).toBeGreaterThanOrEqual(20)
  })
})
