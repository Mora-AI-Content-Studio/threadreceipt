// Media as links (ADR 0010). Every URL is parsed and rebuilt: https only, hostname exactly X's media hosts, no
// credentials or port. Anything else is dropped, so a source can never put an arbitrary link in front of an agent.
import type { Media } from './types.ts'

const HOSTS = new Set(['pbs.twimg.com', 'video.twimg.com'])

export function safeMediaUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 2048) return null
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' || !HOSTS.has(u.hostname) || u.username || u.password || u.port) return null
  return u.toString()
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null)

/**
 * One media object in the official X API's shape (`includes.media`), which FxTwitter is also mapped into. Returns
 * null when it has no usable URL, so the caller reports it as not included.
 */
export function toMedia(m: {
  type?: string | undefined
  url?: string | null | undefined
  preview_image_url?: string | null | undefined
  alt_text?: string | null | undefined
  width?: number | null | undefined
  height?: number | null | undefined
  duration_ms?: number | null | undefined
  variants?:
    | { content_type?: string | undefined; url?: string | undefined; bit_rate?: number | undefined }[]
    | null
    | undefined
}): Media | null {
  const kind = m.type === 'photo' ? 'photo' : m.type === 'animated_gif' ? 'gif' : m.type === 'video' ? 'video' : null
  if (!kind) return null
  const variants = m.variants ?? []
  const mp4 = variants
    .filter((v) => v.content_type === 'video/mp4')
    .sort((a, b) => (b.bit_rate ?? 0) - (a.bit_rate ?? 0))
    .map((v) => safeMediaUrl(v.url))
    .find(Boolean)
  const stream = variants
    .filter((v) => v.content_type === 'application/x-mpegURL')
    .map((v) => safeMediaUrl(v.url))
    .find(Boolean)
  const url = kind === 'photo' ? safeMediaUrl(m.url) : (mp4 ?? safeMediaUrl(m.url))
  if (!url) return null
  const alt = typeof m.alt_text === 'string' && m.alt_text.trim() ? m.alt_text : null
  return {
    kind,
    url,
    previewUrl: kind === 'photo' ? null : safeMediaUrl(m.preview_image_url),
    streamUrl: stream ?? null,
    alt,
    width: num(m.width),
    height: num(m.height),
    durationMs: num(m.duration_ms),
  }
}
