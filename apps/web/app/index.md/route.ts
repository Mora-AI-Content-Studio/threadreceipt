// The home page as Markdown, for agents. `/` with `Accept: text/markdown` is rewritten here (next.config.ts).
import { indexMd } from '@/lib/agent-docs'
import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-static'

export function GET(): Response {
  return new Response(indexMd(), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      // The HTML page is the one to index; this is the same content in another format.
      Link: `<${SITE_URL}/>; rel="canonical"`,
    },
  })
}
