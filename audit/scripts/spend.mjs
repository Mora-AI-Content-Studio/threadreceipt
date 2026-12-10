#!/usr/bin/env node
// Prints X spend from the ledger. Usage: pnpm spend [--since 2026-12-10T19:00:00Z]
import { LEDGER, totals } from './ledger.mjs'

const i = process.argv.indexOf('--since')
const since = i > 0 ? process.argv[i + 1] : undefined
const t = totals(since)
const range = since ? ` since ${since}` : ''
console.log(
  `X spend${range}: ${t.calls} calls, billed estimate $${t.billedUsd.toFixed(3)}, worst case $${t.worstUsd.toFixed(3)} (${LEDGER})`,
)
