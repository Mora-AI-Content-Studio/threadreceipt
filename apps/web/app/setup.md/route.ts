// How a coding agent installs threadreceipt, as Markdown. The page's setup prompt points here. See lib/agent-docs.ts.
import { setupMd } from '@/lib/agent-docs'

// Per request, so the type can follow the Accept header.
export const dynamic = 'force-dynamic'

export function GET(request: Request): Response {
  // Browsers ask for HTML and would download text/markdown, so a person opening the link reads it as plain text.
  const accept = request.headers.get('accept') ?? ''
  const type = accept.includes('text/html') && !accept.includes('text/markdown') ? 'text/plain' : 'text/markdown'
  return new Response(setupMd(), { headers: { 'Content-Type': `${type}; charset=utf-8`, Vary: 'Accept' } })
}
