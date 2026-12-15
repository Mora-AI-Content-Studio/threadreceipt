// The setup commands, in one place for the page's "Use it from your agent" section and the Markdown for agents
// (/setup.md, /llms.txt, /index.md). Plain strings only, so the client component can import them. Each command is one
// the repo documents: the plugin README, the root README's MCP section and packages/core's README.
import { SITE_URL } from '@/lib/site'

export const SETUP_URL = `${SITE_URL}/setup.md`
export const MCP_URL = `${SITE_URL}/api/mcp`

/** The one line a person pastes into a coding agent. */
export const SETUP_PROMPT = `Set up threadreceipt by following ${SETUP_URL}`

const MARKETPLACE = 'Mora-AI-Content-Studio/threadreceipt'
const PLUGIN = 'threadreceipt@threadreceipt'

export const PLUGIN_COMMANDS = {
  /** Typed in Claude Code. */
  marketplace: `/plugin marketplace add ${MARKETPLACE}`,
  install: `/plugin install ${PLUGIN}`,
  /** The same two steps from a terminal, which an agent can run. */
  marketplaceShell: `claude plugin marketplace add ${MARKETPLACE}`,
  installShell: `claude plugin install ${PLUGIN}`,
} as const

export const CLI_COMMANDS = {
  run: 'npx threadreceipt https://x.com/user/status/123',
  options: 'npx threadreceipt <link> --thread --json -o thread.json',
  reasons: 'npx threadreceipt --reasons',
} as const

export const MCP_COMMANDS = {
  claudeRemote: `claude mcp add --transport http threadreceipt ${MCP_URL}`,
  jsonRemote: `{ "mcpServers": { "threadreceipt": { "url": "${MCP_URL}" } } }`,
  claudeLocal: 'claude mcp add threadreceipt -- npx -y -p threadreceipt threadreceipt-mcp',
  claudeLocalToken: 'claude mcp add threadreceipt -e X_BEARER_TOKEN=... -- npx -y -p threadreceipt threadreceipt-mcp',
} as const
