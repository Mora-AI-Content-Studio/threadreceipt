#!/usr/bin/env bash
# Copies X_BEARER_TOKEN from .env.local to the Vercel project's Preview env as a Secret, turns live conversion on
# for Preview, and redeploys a protected preview. Never prints the token. Run from the repo root.
set -euo pipefail
SCOPE=justin-ts-projects-447b32f2
# The value, with surrounding quotes and a trailing CR removed. Piped over stdin: never in ps, history or a file.
token() {
  grep -E '^(export )?X_BEARER_TOKEN=' .env.local | tail -1 | cut -d= -f2- | tr -d '\r' |
    sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"
}
[ -n "$(token)" ] || { echo "X_BEARER_TOKEN is not in .env.local; nothing changed." >&2; exit 2; }
case "$(token)" in *[[:space:]#]*) echo "X_BEARER_TOKEN in .env.local has spaces or a comment; fix the line first." >&2; exit 2 ;; esac
vercel env rm X_BEARER_TOKEN preview --yes --scope "$SCOPE" >/dev/null 2>&1 || true
token | tr -d '\n' | vercel env add X_BEARER_TOKEN preview --sensitive --scope "$SCOPE" >/dev/null
vercel env rm LIVE_CONVERSION preview --yes --scope "$SCOPE" >/dev/null 2>&1 || true
printf on | vercel env add LIVE_CONVERSION preview --no-sensitive --scope "$SCOPE" >/dev/null
# Always a preview: without --target the CLI can deploy to production.
vercel deploy --yes --target preview --scope "$SCOPE" | python3 -I -c "import json,sys;print(json.load(sys.stdin)['deployment']['url'])"
