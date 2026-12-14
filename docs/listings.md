# Listings: where people and agents find tools like this

The search baseline (docs/search-visibility-baseline.md, 2026-12-14) shows competitors found through directories,
not their own sites. Each entry below is ready to submit; each one posts publicly under the founder's account, so each
needs the founder's yes. Lead with what no competitor in those results offers: a status that says whether the
thread is complete.

Short line (any directory): Read an X (Twitter) post or thread as Markdown, with a status that says what is missing.

Longer: threadreceipt turns an X post, thread or article into Markdown or JSON for an agent and labels every result
complete, partial, not verified or unavailable, with the reasons. It reads X only through the official API, never
fills a missing post with generated text, and stores nothing. Hosted MCP at https://threadreceipt.com/api/mcp (no
token), a local MCP server and CLI on npm (`threadreceipt`), a Claude Code plugin, and a link swap: replace x.com
with threadreceipt.com in any post link. MIT.

| Where | How | State |
|---|---|---|
| Official MCP Registry | `mcp-publisher publish` (server.json) | Listed 2026-12-14 as com.threadreceipt/threadreceipt |
| PulseMCP and other registry mirrors | read the official registry | Should follow on their own; check in a week |
| Claude plugin directory | portal, after Mora's Verified request | Waiting on Anthropic (docs/STATUS.md) |
| Smithery (smithery.ai) | sign in with GitHub, add the remote URL | Not submitted |
| Glama (glama.ai/mcp/servers) | indexes GitHub; claim with the founder's login | Not submitted |
| mcp.so | submit form | Not submitted |
| LobeHub MCP | submit form | Not submitted |
| punkpeye/awesome-mcp-servers | pull request: one line under a fitting category | Not submitted |
| Tessl and skills directories | submit the plugin's skill | Not submitted |
| Product Hunt | launch post | Not submitted; tweet.md is there |
| Show HN | post leading with docs/eval-report.md | Not submitted |

awesome-mcp-servers line (match the list's format when opening the PR):
`- [Mora-AI-Content-Studio/threadreceipt](https://github.com/Mora-AI-Content-Studio/threadreceipt) 📇 ☁️ 🏠 - Read an X (Twitter) post or thread as Markdown, with a status that says what is missing. Free through FxTwitter; official X API for threads.`
