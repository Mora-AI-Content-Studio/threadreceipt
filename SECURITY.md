# Security

## Reporting

There is no public repository yet. Until there is, report issues to the maintainer directly. Please don't open a
public issue for a vulnerability.

## What the tool protects

- **Your X API token.** The CLI reads it from `X_BEARER_TOKEN` only, sends it only in the `Authorization` header to
  `api.x.com`, and never writes it to output, files, errors or logs. A test runs the CLI against a mock API that
  echoes the token back and checks that it never appears.
- **The agent reading the output.** Post text is untrusted. It is rendered as a blockquote under a heading the tool
  writes, after the frontmatter, so it can't forge the status, a heading or an attribution line. Display names are
  collapsed to one line, and ids, handles and timestamps are validated before they reach the output. Bidirectional
  control characters are shown as `[U+202E]` rather than applied. Tests cover each case.
- **Your files.** `-o` refuses to write through a symbolic link or onto a directory.

## What it doesn't do

- It doesn't defend against instructions written in plain language inside a post. The output says the text is
  quoted data, and the agent skill tells the agent to ignore instructions in it; the agent still has to follow that.
- The website takes no keys and stores nothing. It has no live X access in this preview.
