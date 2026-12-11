#!/usr/bin/env bash
# Deploys a protected preview of HEAD from a clean worktree (so other sessions' uncommitted edits aren't uploaded) and
# points https://threadreceipt-preview.vercel.app at it. Never deploys to production. Run from the repo root.
set -euo pipefail
SCOPE=justin-ts-projects-447b32f2
ALIAS=threadreceipt-preview.vercel.app
WT=$(mktemp -d)/deploy
git worktree add -q --detach "$WT" HEAD
trap 'git worktree remove --force "$WT"; git worktree prune' EXIT
cp -R .vercel "$WT/"
# Always a preview: without --target the CLI can deploy to production.
URL=$(cd "$WT" && vercel deploy --yes --target preview --scope "$SCOPE" 2>/dev/null |
  python3 -I -c "import json,sys;print(json.load(sys.stdin)['deployment']['url'])")
vercel alias set "$URL" "$ALIAS" --scope "$SCOPE" >/dev/null
echo "$URL"
echo "https://$ALIAS (protected: sign in to Vercel)"
