#!/bin/sh
# Creates a git worktree beside the main checkout with node_modules linked, never installed (machine rule: an install
# costs minutes of CPU and gigabytes). Links are set up so the worktree tests its own code:
# - node_modules and packages/core/node_modules link to the main checkout's;
# - apps/web/node_modules is a real folder of links to the main checkout's entries, except `threadreceipt`, which
#   points at this worktree's packages/core (a plain link to main's folder would test main's core instead).
# .gitignore ignores `node_modules` links as well as folders, and scripts/check-repo.mjs (pre-commit and CI) refuses
# a committed one.
#
# Usage: scripts/worktree.sh <name> [base]   creates ../social-ingest-<name> on a new branch <name> from [base] (HEAD)
# Remove: git worktree remove ../social-ingest-<name>
set -eu
name=${1:?usage: scripts/worktree.sh <name> [base]}
base=${2:-HEAD}
main=$(cd "$(git rev-parse --git-common-dir)/.." && pwd)
wt="$(dirname "$main")/social-ingest-$name"

git -C "$main" worktree add -q -b "$name" "$wt" "$base"
for d in node_modules packages/core/node_modules; do
  [ -e "$main/$d" ] && ln -s "$main/$d" "$wt/$d"
done
mkdir -p "$wt/apps/web/node_modules"
for e in "$main"/apps/web/node_modules/* "$main"/apps/web/node_modules/.[!.]*; do
  [ -e "$e" ] || continue
  n=$(basename "$e")
  [ "$n" = threadreceipt ] && continue
  ln -s "$e" "$wt/apps/web/node_modules/$n"
done
ln -s ../../../packages/core "$wt/apps/web/node_modules/threadreceipt"
git -C "$main" config core.hooksPath .githooks

cat <<MSG
Worktree ready: $wt (branch $name, from $base)
Works here: pnpm check (typecheck, lint, tests, offline eval, bundle check), single test files.
Known limits:
- next build (Turbopack) can't find Next.js through the links. For a local e2e run use
  (cd apps/web && pnpm exec next build --webpack && E2E_PORT=3517 pnpm exec playwright test); CI runs the real build.
- Pick an E2E_PORT no other session uses (it takes that port and the next three, plus +82 for the X stand-in).
MSG
