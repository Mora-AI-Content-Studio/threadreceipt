# Security

## Reporting

Report a vulnerability privately through GitHub: open the repository's **Security** tab and choose **Report a
vulnerability** ([link](https://github.com/Mora-AI-Content-Studio/threadreceipt/security/advisories/new)). Please
don't open a public issue. You'll get a reply in the advisory thread; fixes ship as a new npm release and plugin
version.

## What the tool protects

- **Your X API token.** The CLI reads it from `X_BEARER_TOKEN` only and sends it only in the `Authorization` header
  to `https://api.x.com`. `X_API_BASE_URL` may point only there or at a local test server, and redirects are
  refused. The token is never written to output, files, errors or logs. A test runs the CLI against a mock API that
  echoes the token back and checks that it never appears.
- **The agent reading the output.** Post text is untrusted. It is rendered as a blockquote under a heading the tool
  writes, after the frontmatter, so it can't forge the status, a heading or an attribution line. Display names are
  collapsed to one line with Markdown characters escaped, every kind of line break is normalised before quoting, and
  ids, handles and timestamps are validated before they reach the output. Bidirectional controls and marks are
  shown as code points such as `[U+202E]` rather than applied. Tests cover each case.
- **Your files.** `-o` refuses to write onto a directory or through a symbolic link at the final path (checked
  first, and enforced at write time with `O_NOFOLLOW`). Symbolic links in the parent folders you name are followed,
  as with any command-line tool.

- **The plugin's token.** The Claude Code plugin keeps the X token as a `sensitive` plugin setting (the system
  credential store, masked on entry) and passes it only to its local MCP server as `CLAUDE_PLUGIN_OPTION_X_BEARER_TOKEN`. The skill tells
  Claude never to ask for it in the chat or print it. The plugin runs only its own bundled files with `node`, and
  reaches only `api.x.com`.

## What it doesn't do

- It doesn't defend against instructions written in plain language inside a post. The output says the text is
  quoted data, and the agent skill tells the agent to ignore instructions in it; the agent still has to follow that.
- The website takes no keys from visitors and stores nothing. When live conversion is on, it converts real posts
  with the project's own token, held as a server secret. Live conversion runs only when it is switched on and a token
  is set, with a per-visitor limit per minute and a total spend budget: each X call reserves its worst-case cost
  before it runs and is refused if that could cross the budget. The MCP endpoint `/api/mcp` and the link swap
  (`/<handle>/status/<id>`, which also needs `LIVE_LINK_SWAP`) go through the same check. Link-swap answers are never
  cached or indexed, and HEAD requests or loads from inside another page convert samples only (ADR 0009).
- On a serverless host the spend budget must be one shared counter: the site uses an Upstash Redis store across all
  instances (ADR 0004), and on Vercel without that store live conversion stays off. Without a host like that, the
  budget is counted per server process and limits a burst rather than the total.
