# One spend ledger for every X call
Status: ready-for-agent
Type: task

`audit/spend-ledger.jsonl` (git-ignored) appended by xapi-test, live-audit and the CLI's --ledger flag with estimated
and billed USD per call; a `pnpm spend` script prints the running total. The site logs its per-instance spend as a
metric line. The goal's spend clause reads from this, not a console screenshot.
