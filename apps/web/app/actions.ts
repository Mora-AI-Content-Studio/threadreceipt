'use server'

import { headers } from 'next/headers'
import { type ConvertState, convertUrl } from '@/lib/convert'
import { liveGate } from '@/lib/live'

export async function convert(_prev: ConvertState, form: FormData): Promise<ConvertState> {
  const url = form.get('url')
  const h = await headers()
  // Vercel sets x-forwarded-for; the first address is the client.
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'local'
  return convertUrl(typeof url === 'string' ? url : '', form.get('thread') === 'on', undefined, () => liveGate(ip))
}
