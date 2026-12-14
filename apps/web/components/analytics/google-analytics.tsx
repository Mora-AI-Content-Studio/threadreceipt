'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'
import { COOKIE_CONSENT_CHANGE_EVENT, readCookieConsent } from '@/lib/cookie-consent'

/** The GA4 measurement ID (G-…). It is public in the page source, but it lives in the environment, not in code. */
export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID

/** Loads Google Analytics 4 only after the visitor accepts cookies. Nothing from Google loads before that. */
export function GoogleAnalytics() {
  const [accepted, setAccepted] = useState(false)

  useEffect(() => {
    const sync = () => setAccepted(readCookieConsent() === 'accepted')
    sync()
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync)
    return () => window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync)
  }, [])

  if (!GA_MEASUREMENT_ID || !accepted) return null

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');`}
      </Script>
    </>
  )
}
