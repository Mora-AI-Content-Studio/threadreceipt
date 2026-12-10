import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { render } from '../src/index.ts'
import { fixturesDir, manifest, runCase } from './helpers.ts'

async function result(id: string) {
  const c = manifest.cases.find((x) => x.id === id)
  if (!c) throw new Error(`${id} missing`)
  return runCase(c)
}

describe('render markdown matches hand-written gold', () => {
  for (const id of ['P01', 'P05', 'T03', 'I01', 'I02']) {
    it(id, async () => {
      const gold = readFileSync(join(fixturesDir, `gold/${id}.md`), 'utf8')
      expect(render(await result(id), 'markdown')).toBe(gold)
    })
  }
})

describe('render invariants on every fixture', () => {
  for (const c of manifest.cases) {
    it(`${c.id}: frontmatter comes first and carries the status`, async () => {
      const r = await result(c.id)
      const md = render(r, 'markdown')
      expect(md.startsWith('---\nschema_version: 1\n')).toBe(true)
      const front = md.slice(0, md.indexOf('\n---\n', 4) + 5)
      expect(front).toContain(`\nstatus: ${r.status}\n`)
      expect(front).toContain(`\nreasons: [${r.reasons.join(', ')}]\n`)
      // Nothing after the frontmatter may open another frontmatter block or a top-level heading.
      const body = md.slice(front.length)
      expect(body).not.toMatch(/^---$/m)
      expect(body).not.toMatch(/^# /m)
      // Every line of source text is inside a blockquote: no source line can stand at the top level.
      for (const item of r.items) {
        for (const block of item.blocks) {
          for (const line of block.text.split('\n').filter((l) => l.trim())) {
            expect(body).toContain(`> ${line}`)
            expect(body.split('\n')).not.toContain(line)
          }
        }
      }
    })

    it(`${c.id}: JSON round-trips and agrees with markdown`, async () => {
      const r = await result(c.id)
      const json = JSON.parse(render(r, 'json'))
      expect(json.schemaVersion).toBe(1)
      expect(json.status).toBe(r.status)
      expect(json.reasons).toEqual(r.reasons)
      expect(render(r, 'json')).toBe(render(r, 'json'))
    })
  }

  it('every non-complete result explains each reason in the body', async () => {
    for (const c of manifest.cases) {
      const r = await result(c.id)
      const md = render(r, 'markdown')
      for (const reason of r.reasons) expect(md).toContain(`\n- ${reason}: `)
    }
  })
})
