// Every recording through the live adapter: xApiSource asking a stand-in that answers from the recording gives the
// same result as replaying the recording directly. This checks the requests xApiSource sends and how it reads the
// answers, across every fixture, threads and error cases included, with no network.
import { describe, expect, it } from 'vitest'
import { answer, standInFetch } from '../../../fixtures/x-standin.ts'
import { ingest, type Recording, recordedSource, xApiSource } from '../src/index.ts'
import { loadRecording, manifest, NOW } from './helpers.ts'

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
      const replay = await ingest(
        { url: c.url },
        { source: recordedSource(rec, { trust: 'fixture' }), scope, now: NOW },
      )
      const { fetch } = standInFetch(rec)
      const viaLive = await ingest({ url: c.url }, { source: xApiSource('stand-in', { fetch }), scope, now: NOW })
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
