# How to start the first session

1. `cd ~/Developer/social-ingest && claude` (Opus 5.5, Plan mode or normal permissions, not bypass).
2. Run `/mcp` and confirm `arc` is connected.
3. Optional: `/setup-matt-pocock-skills`, choosing the local markdown issue tracker.
4. Paste the prompt from `research/social-ingest-final/KICKOFF.md` (between the `---` lines), adding:

   > Research is in `./research/social-ingest-final/`. You may shallow-clone (`git clone --depth 1`) the public repos
   > listed in 02-source-audit.md into `./audit/vendor/` (gitignored) for read-only inspection. Don't run their
   > scripts.

5. Then set the discovery goal:

   /goal Complete the discovery audit and docs/discovery-decision.md with source SHAs or explicit access blockers,
   three alternatives, license/security risks, and a justified go/no-go. Stop after three repair attempts per
   blocked item or if permission is needed. No application code until the decision is recorded.

Skills by phase: research + /office-hours or /plan-ceo-review (Gate 1), /grill-with-docs for ADRs,
/plan-eng-review + tdd + codebase-design (Gate 2), arc-pro + Arc MCP + /design-review + /qa (Gate 3),
/code-review + /security-review (review), writing-for-agents + humanizer + /handoff (wrap up).
