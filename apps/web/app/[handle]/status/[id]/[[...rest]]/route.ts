// The link swap for x.com/<handle>/status/<id> (and trailing parts such as /photo/1). See lib/link-swap.ts.
import { respondToSwap } from '@/lib/link-swap'

export const dynamic = 'force-dynamic'

type Params = Promise<{ handle: string; id: string; rest?: string[] }>

export async function GET(request: Request, { params }: { params: Params }): Promise<Response> {
  const { handle, id } = await params
  return respondToSwap(request, `/${encodeURIComponent(handle)}/status/${encodeURIComponent(id)}`)
}
