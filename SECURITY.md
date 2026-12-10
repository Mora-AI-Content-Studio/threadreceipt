# Security

## Reporting

There is no public repository or security contact yet. Both are set when the founder chooses the repository owner,
before anything is published. Until then, please don't open a public issue for a vulnerability.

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

## What it doesn't do

- It doesn't defend against instructions written in plain language inside a post. The output says the text is
  quoted data, and the agent skill tells the agent to ignore instructions in it; the agent still has to follow that.
- The website takes no keys and stores nothing. It has no live X access in this preview.
