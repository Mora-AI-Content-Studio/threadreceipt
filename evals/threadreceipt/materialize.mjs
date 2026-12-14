#!/usr/bin/env node
// Copies this test root to evals/.run/threadreceipt with every link replaced by what it points to, and prints the
// copy's path. The eval scripts in package.json run `claude plugin eval` on the copy.
//
// Why: this folder links .claude-plugin, .mcp.json, skills and dist to plugins/threadreceipt, so the installed plugin
// carries no evals. Since Claude Code 2.1.346 the eval's sandboxed shell can't follow a link whose real path is
// outside the plugin root: every "with plugin" run failed with MODULE_NOT_FOUND on dist/threadreceipt.mjs while the
// skill (loaded by Claude Code itself) still resolved. A copy with real files works under either behaviour.
import { cpSync, rmSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dest = join(here, '..', '.run', 'threadreceipt')
const skip = [join(here, 'cases', 'results'), join(here, 'materialize.mjs')]

rmSync(dest, { recursive: true, force: true })
cpSync(here, dest, {
  recursive: true,
  dereference: true,
  filter: (src) => !skip.some((s) => src === s || src.startsWith(s + sep)),
})
console.log(dest)
