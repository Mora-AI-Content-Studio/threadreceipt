import { useSyncExternalStore } from 'react'

/** Cookie consent shared by the banner and the Google tag. The tag loads only after 'accepted'. */
const COOKIE_NAME = 'threadreceipt_cookie_consent'
const CHANGE_EVENT = 'threadreceipt_cookie_consent_change'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180

export type CookieConsent = 'accepted' | 'declined' | 'unset'

function read(): CookieConsent {
  const entry = document.cookie.split(';').find((c) => c.trim().startsWith(`${COOKIE_NAME}=`))
  const value = entry?.split('=')[1]?.trim()
  return value === 'accepted' || value === 'declined' ? value : 'unset'
}

export function setCookieConsent(value: 'accepted' | 'declined'): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in Safari and Firefox
  document.cookie = `${COOKIE_NAME}=${value}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => window.removeEventListener(CHANGE_EVENT, onChange)
}

/** The visitor's choice, or null while the server renders and during hydration (so neither the banner nor the tag shows early). */
export function useCookieConsent(): CookieConsent | null {
  return useSyncExternalStore(subscribe, read, () => null)
}
