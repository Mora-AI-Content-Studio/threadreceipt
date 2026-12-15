// Every recorded 200 response must match X's published schema (OpenAPI 2.175 subset), so "synthetic" still means
// "shaped like the real API".
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { describe, expect, it } from 'vitest'
import { fixturesDir, loadRecording, manifest } from './helpers.ts'

const schema = JSON.parse(readFileSync(join(fixturesDir, 'schema/x-api-subset.json'), 'utf8'))
const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true })
ajv.addSchema(schema, 'x')
const lookupSchema = ajv.getSchema('x#/$defs/GetPostsByIdResponse')
const searchSchema = ajv.getSchema('x#/$defs/SearchPostsAllResponse')

type Rec = {
  lookups: Record<string, { status: number; body: unknown; shape?: string }>
  conversation?: { status: number; body: unknown; shape?: string }
}

describe('fixture recordings match X OpenAPI', () => {
  it('loads both response schemas', () => {
    expect(lookupSchema).toBeTypeOf('function')
    expect(searchSchema).toBeTypeOf('function')
  })

  for (const c of manifest.cases.filter((x) => x.recording)) {
    it(`${c.id}: ${c.covers}`, () => {
      const rec = loadRecording(c) as Rec
      for (const [id, res] of Object.entries(rec.lookups)) {
        // FxTwitter responses are not X's shape; source-parity.mjs checks them against real captures instead.
        if (res.status !== 200 || res.shape === 'fxtwitter') continue
        const valid = lookupSchema?.(res.body)
        expect(valid, `${c.id} lookup ${id}: ${JSON.stringify(lookupSchema?.errors?.slice(0, 3))}`).toBe(true)
      }
      if (rec.conversation?.status === 200 && rec.conversation.shape !== 'fxtwitter') {
        const valid = searchSchema?.(rec.conversation.body)
        expect(valid, `${c.id} conversation: ${JSON.stringify(searchSchema?.errors?.slice(0, 3))}`).toBe(true)
      }
    })
  }

  it('has a held-out split of at least 15% of cases', () => {
    const heldout = manifest.cases.filter((c) => c.split === 'heldout').length
    expect(heldout / manifest.cases.length).toBeGreaterThanOrEqual(0.15)
  })
})
