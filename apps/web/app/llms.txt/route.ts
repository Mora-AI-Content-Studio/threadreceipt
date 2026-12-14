// A short guide for agents (llmstxt.org format), built from the same constants as the page. See lib/agent-docs.ts.
import { llmsTxt } from '@/lib/agent-docs'

export const dynamic = 'force-static'

export function GET(): Response {
  return new Response(llmsTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
