#!/usr/bin/env node
// Repository hygiene that no linter covers. Reads the git index, so as a pre-commit hook it sees what is about to be
// committed. Run by `pnpm check` (and so CI) and by .githooks/pre-commit.
//
// - A tracked symlink stays inside the repository (evals/threadreceipt links to the plugin's files) and never
//   involves node_modules. Worktrees here link node_modules from the main checkout; a committed link of that kind
//   points nowhere in CI and at itself in the main checkout (45b3b4a broke every CI run that way).
// - Nothing tracked under a node_modules directory.
import { execFileSync } from 'node:child_process'
import { isAbsolute, normalize, posix } from 'node:path'

const entries = execFileSync('git', ['ls-files', '-s', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\0')
  .filter(Boolean)
  .map((line) => {
    const [meta, path] = line.split('\t')
    const [mode, sha] = meta?.split(' ') ?? []
    return { mode, sha: sha ?? '', path: path ?? '' }
  })

const NM = /(^|\/)node_modules(\/|$)/
function linkProblem(path, sha) {
  const target = execFileSync('git', ['cat-file', 'blob', sha], { encoding: 'utf8' })
  const resolved = posix.normalize(posix.join(posix.dirname(path), target))
  if (NM.test(path) || NM.test(target)) return `${path}: a symlink involving node_modules is tracked (-> ${target})`
  if (isAbsolute(target) || resolved.startsWith('..') || normalize(resolved) === '.')
    return `${path}: a tracked symlink points outside the repository (-> ${target})`
  return null
}

const problems = [
  ...entries
    .filter((e) => e.mode === '120000')
    .map((e) => linkProblem(e.path, e.sha))
    .filter((p) => p !== null),
  ...entries.filter((e) => e.mode !== '120000' && NM.test(e.path)).map((e) => `${e.path}: tracked inside node_modules`),
]
if (problems.length) {
  console.error(`check-repo: ${problems.length} problem(s). Untrack with: git rm --cached <path>`)
  for (const p of problems) console.error(`  ${p}`)
  process.exit(1)
}
console.log(
  `check-repo: ok (${entries.length} tracked files; symlinks stay in the repository; nothing under node_modules)`,
)
