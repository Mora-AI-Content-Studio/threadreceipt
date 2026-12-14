'use server'

import { headers } from 'next/headers'
import { type ConvertState, convertUrl } from '@/lib/convert'
import { liveGate } from '@/lib/live'
import { clientIp } from '@/lib/request'

export async function convert(_prev: ConvertState, form: FormData): Promise<ConvertState> {
  const url = form.get('url')
  const ip = clientIp(await headers())
  return convertUrl(typeof url === 'string' ? url : '', form.get('thread') === 'on', undefined, () => liveGate(ip))
}
