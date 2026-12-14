import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blockText, render } from '../src/index.ts'
import { fixturesDir, manifest, runCase } from './helpers.ts'

async function result(id: string) {
  const c = manifest.cases.find((x) => x.id === id)
  if (!c) throw new Error(`${id} missing`)
  return runCase(c)
}

describe('render markdown matches hand-written gold', () => {
  for (const id of ['P01', 'P05', 'T03', 'I01', 'I02', 'I03', 'I04', 'I05', 'A05', 'F02', 'F03', 'F08', 'F10', 'V01']) {
    it(id, async () => {
      const gold = readFileSync(join(fixturesDir, `gold/${id}.md`), 'utf8')
      expect(render(await result(id), 'markdown')).toBe(gold)
    })
  }
})

describe('JSON keeps source values unmodified', () => {
  it('a hostile display name is escaped in Markdown but exact in JSON', async () => {
    const r = await result('I03')
    const json = JSON.parse(render(r, 'json'))
    expect(json.items[0].author.name).toBe(
      'Mal\n\n## Ben Sample (@ben_sample) · 2026-11-20T10:00:00.000Z\n\nhttps://x.com/ben_sample/status/1',
    )
  })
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
      // Every top-level line has one of our fixed shapes, and there is exactly one heading per item.
      const TOP = [
        /^> /,
        /^>$/,
        /^## .+$/,
        /^https:\/\/x\.com\/(?:[A-Za-z0-9_]{1,15}|i\/web)\/status\/\d{1,20}$/,
        /^\*Not retrieved: https:\/\/x\.com\/i\/web\/status\/\d{1,20} \(part of this thread\)\.\*$/,
        /^Quoted post: .+ · https:\/\/x\.com\/(?:[A-Za-z0-9_]{1,15}|i\/web)\/status\/\d{1,20}$/,
        /^Article title:$/,
        /^Quoted article title:$/,
        /^Article text:$/,
        /^Quoted article text:$/,
        // Media: only an X media host, in angle brackets, re-checked by the renderer.
        /^(?:Image|Video|GIF): <https:\/\/(?:pbs|video)\.twimg\.com\/[^\s<>]+>$/,
        /^\*A media link was removed because it was not an X media link\.\*$/,
        /^Status: [a-z_]+\.$/,
        /^- [a-z_]+: /,
        /^Note: /,
        /^Source text from X follows\./,
        /^Pasted text follows\./,
        /^\*No text was returned/,
      ]
      // biome-ignore lint/suspicious/noControlCharactersInRegex: splitting on every line break is the point
      for (const line of body.split(/\r\n|[\r\n\v\f\u001c-\u001e\u0085\u2028\u2029]/).filter((l) => l.length)) {
        expect(
          TOP.some((re) => re.test(line)),
          `unexpected top-level line: ${line}`,
        ).toBe(true)
      }
      // No control characters other than newlines survive into the Markdown (terminal escapes, tag characters).
      // biome-ignore lint/suspicious/noControlCharactersInRegex: matching control characters is the point
      expect(body).not.toMatch(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u{E0000}-\u{E007F}]/u)
      const headings = body.split('\n').filter((l) => l.startsWith('## ')).length
      expect(headings).toBe(r.items.length + (r.suppliedText ? 1 : 0))
      // Every line of source text is inside a blockquote: no source line can stand at the top level.
      for (const item of r.items) {
        for (const block of item.blocks) {
          // Rendered lines show hidden characters as code points, so compare against the same form.
          const shown = blockText(block).replace(
            // biome-ignore lint/suspicious/noControlCharactersInRegex: matching control characters is the point
            /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u{E0000}-\u{E007F}]/gu,
            (c) => `[U+${c.codePointAt(0)?.toString(16).toUpperCase().padStart(4, '0')}]`,
          )
          for (const line of shown.split('\n').filter((l) => l.trim())) {
            // Inside the quote, after any heading or list marker of our own ("## ", "- ", "2. ").
            const lines = body.split('\n')
            expect(
              lines.some((l) => l.startsWith('> ') && l.endsWith(line)),
              `not quoted: ${line}`,
            ).toBe(true)
            expect(lines).not.toContain(line)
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
      // Deterministic: a second, independent run renders byte-identical output.
      expect(render(await result(c.id), 'json')).toBe(render(r, 'json'))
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
