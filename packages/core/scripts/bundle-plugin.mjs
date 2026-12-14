#!/usr/bin/env node
// Builds the two single-file programs the Claude Code plugin ships, so the plugin needs no npm install and downloads
// nothing at run time: plugins/threadreceipt/dist/threadreceipt.mjs (the CLI) and threadreceipt-mcp.mjs (the local
// MCP server). Both run with plain `node` 22.12+, unminified so a reviewer can read them.
// Usage: node packages/core/scripts/bundle-plugin.mjs [--check]   (--check fails if the committed files differ)
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

const core = fileURLToPath(new URL('..', import.meta.url))
const outDir = fileURLToPath(new URL('../../../plugins/threadreceipt/dist/', import.meta.url))
const check = process.argv.includes('--check')
const version = JSON.parse(readFileSync(join(core, 'package.json'), 'utf8')).version
const ENTRIES = [
  ['src/cli.ts', 'threadreceipt.mjs'],
  ['src/mcp.ts', 'threadreceipt-mcp.mjs'],
]

const tmp = mkdtempSync(join(tmpdir(), 'tr-bundle-'))
let stale = 0
try {
  for (const [entry, name] of ENTRIES) {
    const bundle = await rolldown({ input: join(core, entry), platform: 'node', logLevel: 'silent' })
    const dir = join(tmp, name)
    await bundle.write({
      dir,
      format: 'esm',
      entryFileNames: name,
      codeSplitting: false,
      banner: `// threadreceipt ${version}, bundled from packages/core/${entry} by packages/core/scripts/bundle-plugin.mjs. MIT.\n// Source: packages/core/src in the threadreceipt repository.`,
    })
    await bundle.close()
    // The plugin runs these with `node <file>`, so the source's shebang is dropped (the directory refuses files that
    // start with #!).
    // rolldown names each bundled module in a comment, as a path from the current directory. In a worktree whose
    // node_modules links to another checkout that path runs through the other checkout, so it is written back to
    // node_modules/... here and the output is the same wherever it is built.
    const built = readFileSync(join(dir, name), 'utf8')
      .replace(/^#![^\n]*\n/, '')
      .replace(/^\/\/ [^\n]*?\/?(node_modules\/\.pnpm\/)/gm, '// $1')
    const target = join(outDir, name)
    if (check) {
      let committed = ''
      try {
        committed = readFileSync(target, 'utf8')
      } catch {}
      if (committed !== built) {
        console.error(`${name}: out of date. Run node packages/core/scripts/bundle-plugin.mjs and commit.`)
        stale++
      }
    } else {
      mkdirSync(outDir, { recursive: true })
      writeFileSync(target, built)
      console.log(`${name}: ${Math.round(built.length / 1024)} KB`)
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
process.exit(stale ? 1 : 0)
