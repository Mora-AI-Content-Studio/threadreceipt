import { InputError } from './errors.ts'

export type XUrl =
  | { kind: 'post'; id: string; handle: string | null; canonicalUrl: string }
  | { kind: 'article-link'; id: null; handle: null; canonicalUrl: string }

const HOSTS = new Set(['x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com'])
const HANDLE = /^[A-Za-z0-9_]{1,15}$/
const ID = /^\d{1,20}$/

/** Parse an X or Twitter link into a post identity. Accepts only X hosts; never follows redirects or fetches. */
export function parseXUrl(raw: string): XUrl {
  const trimmed = raw.trim()
  if (!trimmed) throw new InputError('Paste an X post link, for example https://x.com/user/status/123.')
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    throw new InputError('That is not a link. Paste an X post link, for example https://x.com/user/status/123.')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:')
    throw new InputError('Only http and https links are supported.')
  if (url.username || url.password) throw new InputError('Links with a username or password are not supported.')
  if (url.port) throw new InputError('Links with a port number are not supported.')
  if (!HOSTS.has(url.hostname.toLowerCase())) throw new InputError('Only x.com and twitter.com links are supported.')

  const parts = url.pathname.split('/').filter(Boolean)
  if (parts[0] === 'i' && parts[1] === 'article' && parts[2] && ID.test(parts[2])) {
    return { kind: 'article-link', id: null, handle: null, canonicalUrl: `https://x.com/i/article/${parts[2]}` }
  }
  if (parts[0] === 'i' && (parts[1] === 'web' || parts[1] === 'status')) {
    const id = parts[1] === 'web' ? (parts[2] === 'status' ? parts[3] : undefined) : parts[2]
    if (id && ID.test(id)) return { kind: 'post', id, handle: null, canonicalUrl: `https://x.com/i/web/status/${id}` }
  }
  const [handle, segment, id] = parts
  if (handle && segment === 'status' && id && HANDLE.test(handle) && ID.test(id)) {
    return { kind: 'post', id, handle, canonicalUrl: `https://x.com/${handle}/status/${id}` }
  }
  throw new InputError('That X link is not a post. Use a link like https://x.com/user/status/123.')
}

export function postUrl(id: string, handle: string | null): string {
  return handle ? `https://x.com/${handle}/status/${id}` : `https://x.com/i/web/status/${id}`
}
