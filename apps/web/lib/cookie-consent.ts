/** Cookie consent shared by the banner and the Google tag. The tag loads only after "accepted". */
export const COOKIE_CONSENT_NAME = 'threadreceipt_cookie_consent'
export const COOKIE_CONSENT_CHANGE_EVENT = 'threadreceipt_cookie_consent_change'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180

export type CookieConsentValue = 'accepted' | 'declined'

export function readCookieConsent(): CookieConsentValue | null {
  if (typeof document === 'undefined') return null
  const entry = document.cookie.split(';').find((c) => c.trim().startsWith(`${COOKIE_CONSENT_NAME}=`))
  const value = entry?.split('=')[1]?.trim()
  return value === 'accepted' || value === 'declined' ? value : null
}

export function writeCookieConsent(value: CookieConsentValue): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in Safari and Firefox
  document.cookie = `${COOKIE_CONSENT_NAME}=${value}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_CHANGE_EVENT, { detail: { value } }))
}
