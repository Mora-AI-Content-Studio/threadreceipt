# Security

## Reporting

The repository is private in the Mora-AI-Content-Studio GitHub organisation. Report a vulnerability to the
organisation's owners through a draft security advisory on the repository (Security tab), not a public issue. When
the repository goes public, GitHub's private vulnerability reporting will be turned on and named here.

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
  credential store, masked on entry) and passes it only to its local MCP server as `X_BEARER_TOKEN`. The skill tells
  Claude never to ask for it in the chat or print it. The plugin runs only its own bundled files with `node`, and
  declares `api.x.com` as the one host it reaches.

## What it doesn't do

- It doesn't defend against instructions written in plain language inside a post. The output says the text is
  quoted data, and the agent skill tells the agent to ignore instructions in it; the agent still has to follow that.
- The website takes no keys from visitors and stores nothing. On the preview it converts real posts with the
  project's own token, held as a Vercel secret. Live conversion runs only when `LIVE_CONVERSION=on` and a token is
  set (a kill switch), with a per-visitor limit per minute and a total spend budget: each X call reserves its
  worst-case cost before it runs and is refused if that could cross the budget (`apps/web/lib/live.ts`, ADR 0004).
  The budget is held per server process, so on Vercel it limits a burst, not the total; until a shared store exists
  the preview stays behind Vercel deployment protection. The MCP endpoint `/api/mcp` goes through the same gate.
