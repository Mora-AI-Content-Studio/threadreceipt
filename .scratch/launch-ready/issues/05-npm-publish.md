# Publish the CLI to npm as threadreceipt
Status: ready-for-human
Type: task
Blocked by: 02, 04

Agent prepares: version 0.1.0, files list, provenance, `npm pack` check, README install section, plugin skill
switched to `npx threadreceipt`. Founder runs `npm publish` (needs their npm login) or approves the agent running it.

## Comments

2026-12-10, agent: prepared. Version 0.1.0, metadata, package README and LICENSE, `prepack` builds. `npm pack` gives
threadreceipt-0.1.0.tgz (39 files, 35 kB); installed in an empty folder it converts a real post (exit 0). The name is
free on npm. `"private": true` stays until the founder approves. To publish (founder, logged in to npm):

    cd packages/core && npm pkg delete private && npm publish --access public

Then the agent switches the skill and root README to `npx -y threadreceipt@0.1.0` (not before: the command 404s until
the package exists) and runs `npx threadreceipt@0.1.0 <link>` from a clean folder.
