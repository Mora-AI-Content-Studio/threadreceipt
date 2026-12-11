# Plugin works from the marketplace with no build
Status: ready-for-agent
Type: task
Blocked by: 05

Fresh agent in a clean folder installs the plugin from the Mora-AI-Content-Studio marketplace, reads a real thread and
acts on its status, with no clone or build.

## Comments

2026-12-11, agent: 0.2.0 installs from `Mora-AI-Content-Studio/threadreceipt` into an isolated config (only the
plugin folder is installed); a fresh agent with the installed 0.1.1 read a live thread honestly (dontAsk mode); with
0.2.0 the bundled CLI ran in auto mode on a saved file; the installed MCP server converted a live post with a token.
Open: an agent calling `read_post` with the token entered through the plugin setting.
