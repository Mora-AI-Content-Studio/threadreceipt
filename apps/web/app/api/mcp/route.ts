// Remote MCP endpoint: one read tool. It goes through the same convertUrl and liveGate as the page's server action,
// so the key, the spend budget, the per-IP limit and the kill switch apply here too; there is no second path to X.
import { createMcpHandler } from 'mcp-handler'
import { READ_POST_TOOL } from 'threadreceipt'
import { z } from 'zod'
import { type ConvertState, convertUrl } from '@/lib/convert'
import { liveGate } from '@/lib/live'
import { clientIp } from '@/lib/request'

const NOT_CONVERTED: Record<Exclude<ConvertState['kind'], 'result' | 'input-error'>, string> = {
  'live-off':
    'Live conversion is off on this server. Run the threadreceipt CLI instead (npx threadreceipt <link>): free, with no X account.',
  'budget-used':
    "This server's X API budget is used up. Run the threadreceipt CLI instead (npx threadreceipt <link>): free, with no X account.",
  'rate-limited': 'Too many conversions from this address. Wait a minute and try again.',
  error: 'Something went wrong while converting. Nothing was returned; try again later.',
  idle: 'Give an x.com or twitter.com post link.',
}

// The core's tool definition as the zod shape mcp-handler wants. Every limit and description is read from it.
const FIELDS = READ_POST_TOOL.inputSchema.properties
/** threadreceipt's version, as the stdio server reports it. test/mcp.test.ts fails if it drifts from packages/core. */
const SERVER_VERSION = '0.5.1'

const INPUT = {
  url: z.string().max(FIELDS.url.maxLength).describe(FIELDS.url.description),
  thread: z.boolean().optional().describe(FIELDS.thread.description),
  format: z.enum(FIELDS.format.enum).optional().describe(FIELDS.format.description),
}

function handlerFor(request: Request) {
  const ip = clientIp(request.headers)
  return createMcpHandler(
    (server) => {
      server.registerTool(
        READ_POST_TOOL.name,
        {
          title: READ_POST_TOOL.title,
          description: READ_POST_TOOL.description,
          inputSchema: INPUT,
          annotations: READ_POST_TOOL.annotations,
        },
        async ({ url, thread, format }) => {
          const state = await convertUrl(url, thread ?? false, undefined, () => liveGate(ip))
          if (state.kind === 'result') {
            return { content: [{ type: 'text', text: format === 'json' ? state.json : state.markdown }] }
          }
          const text = state.kind === 'input-error' ? state.message : NOT_CONVERTED[state.kind]
          return { isError: true, content: [{ type: 'text', text }] }
        },
      )
    },
    // Without this, mcp-handler introduces the server as its template ("mcp-typescript server on vercel", 0.1.0), and
    // that is the name MCP clients show. Same identity as the stdio server in packages/core/src/mcp.ts.
    { serverInfo: { name: 'threadreceipt', version: SERVER_VERSION } },
  )
}

async function handle(request: Request): Promise<Response> {
  return handlerFor(request)(request)
}

export { handle as GET, handle as POST }
