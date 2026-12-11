// Builds a paired blind pack from two harness runs: rounds/<round>/blind-pair/{P,Q}/<shot>.png, with the
// before/after assignment chosen at random and written to rounds/<round>/pair-key.json, outside the blind folder.
// Usage: node pair.mjs <before-run> <after-run> <round>   (runs as rounds/<name>/<label>)
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const rounds = new URL('../rounds/', import.meta.url).pathname
const [before, after, round] = process.argv.slice(2)
if (!round) throw new Error('usage: node pair.mjs <before-run> <after-run> <round>')
const flip = Math.random() < 0.5
const key = flip ? { P: after, Q: before } : { P: before, Q: after }
const out = join(rounds, round)
for (const [letter, run] of Object.entries(key)) {
  const src = join(rounds, run, 'judge')
  const dst = join(out, 'blind-pair', letter)
  mkdirSync(dst, { recursive: true })
  for (const f of readdirSync(src)) copyFileSync(join(src, f), join(dst, f))
}
writeFileSync(join(out, 'pair-key.json'), JSON.stringify(key, null, 2))
console.log(`blind pack in ${join(out, 'blind-pair')}`)
