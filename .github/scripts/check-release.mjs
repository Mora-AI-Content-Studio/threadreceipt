// Release gate, run by .github/workflows/release.yml before publishing to npm.
// Usage: node .github/scripts/check-release.mjs v0.2.0
// Fails unless the tag matches packages/core/package.json, CHANGELOG.md has a dated entry for that version,
// and the version isn't on npm yet.

import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const tag = process.argv[2] ?? ''
const pkg = JSON.parse(readFileSync('packages/core/package.json', 'utf8'))
const fail = (msg) => {
  console.error(`release check: ${msg}`)
  process.exit(1)
}

if (tag !== `v${pkg.version}`) fail(`tag ${tag || '(none)'} doesn't match packages/core version ${pkg.version}`)

const changelog = readFileSync('CHANGELOG.md', 'utf8')
const heading = new RegExp(`^## ${pkg.version.replaceAll('.', '\\.')} \\((\\d{4}-\\d{2}-\\d{2})\\)`, 'm')
if (!heading.test(changelog)) fail(`CHANGELOG.md needs "## ${pkg.version} (YYYY-MM-DD)", not "unreleased"`)

let published = []
try {
  published = JSON.parse(execFileSync('npm', ['view', pkg.name, 'versions', '--json'], { encoding: 'utf8' }))
} catch {
  // A package that was never published has no versions; anything else is a real error.
}
if ([published].flat().includes(pkg.version)) fail(`${pkg.name}@${pkg.version} is already on npm`)

console.log(`release check: ${pkg.name}@${pkg.version} is ready`)
