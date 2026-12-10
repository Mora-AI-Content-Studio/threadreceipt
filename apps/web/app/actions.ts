'use server'

import { type ConvertState, convertUrl } from '@/lib/convert'

export async function convert(_prev: ConvertState, form: FormData): Promise<ConvertState> {
  const url = form.get('url')
  return convertUrl(typeof url === 'string' ? url : '', form.get('thread') === 'on')
}
