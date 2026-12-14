// The link swap for x.com/i/... links: /i/web/status/<id>, /i/status/<id> and /i/article/<id>. See lib/link-swap.ts.
import { respondToSwap } from '@/lib/link-swap'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: { params: Promise<{ rest: string[] }> }): Promise<Response> {
  const { rest } = await params
  return respondToSwap(request, `/i/${rest.map(encodeURIComponent).join('/')}`)
}
