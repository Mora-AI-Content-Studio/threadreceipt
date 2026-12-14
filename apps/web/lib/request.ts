/** The client's address for the per-IP limit. Vercel sets x-forwarded-for; its first address is the client. */
export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'local'
}
