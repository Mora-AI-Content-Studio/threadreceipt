// A short guide for agents (llmstxt.org format), built from the same constants as the page. See lib/agent-docs.ts.
import { llmsTxt } from '@/lib/agent-docs'

// Read per request, like the page, so the text follows the live switches without a rebuild.
export const dynamic = 'force-dynamic'

export function GET(): Response {
  return new Response(llmsTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
